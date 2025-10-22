import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import ffmpeg from "fluent-ffmpeg";
import fs from "fs";
import path from "path";

// ✅ ffmpeg Layer 경로 지정
ffmpeg.setFfmpegPath("/opt/ffmpeg/ffmpeg");

// S3의 stream → Buffer 변환 유틸
const streamToBuffer = async (stream) => {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
};

// Lambda 핸들러
export const handler = async (event) => {
  console.log("🔍 Checking ffmpeg path:", fs.existsSync("/opt/ffmpeg/ffmpeg"));
  
  try {
    const s3 = new S3Client({ region: "ap-northeast-2" });
    // 1️⃣ S3 이벤트에서 파일 정보 추출
    const record = event.Records?.[0];
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "));
    
    console.log(`🎧 Converting: ${bucket}/${key}`);

    // 2️⃣ S3에서 원본 파일 (WAV) 다운로드
    const inputPath = "/tmp/input.wav";
    const outputPath = "/tmp/output.m4a";

    const { Body } = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const buffer = await streamToBuffer(Body);
    fs.writeFileSync(inputPath, buffer);

    // 3️⃣ ffmpeg 변환 수행 (Layer 사용)
    await new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .audioCodec("aac")
        .format("mp4") // .m4a 확장자는 mp4 컨테이너 기반
        .on("end", resolve)
        .on("error", reject)
        .save(outputPath);
    });

    // 4️⃣ 변환된 파일 S3 업로드
    const outBuffer = fs.readFileSync(outputPath);
    const newKey = key.replace(/\.wav$/i, ".m4a");

    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: newKey,
        Body: outBuffer,
        ContentType: "audio/mp4",
      })
    );

    console.log(`✅ Upload complete: ${newKey}`);
    return {
      statusCode: 200,
      body: JSON.stringify({ message: `Converted ${key} → ${newKey}` }),
    };
  } catch (err) {
    console.error("❌ Conversion failed:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};