# convertPodcastToM4A

AWS Lambda 환경에서 팟캐스트용 WAV 오디오 파일을 M4A(AAC) 포맷으로 변환하는 모듈입니다. S3 버킷에 업로드된 원본 파일을 감지하여 자동으로 변환하고, 결과 파일을 다시 S3에 저장합니다.

## 구성 및 동작
- AWS Lambda(Node.js) 함수가 S3 `ObjectCreated` 이벤트로 트리거됩니다.
- Lambda는 `@aws-sdk/client-s3`를 이용해 원본 WAV 파일을 `/tmp` 디렉터리로 내려받습니다.
- `fluent-ffmpeg`가 `/opt/ffmpeg/ffmpeg` 경로에 존재하는 ffmpeg 바이너리를 호출해 M4A(AAC) 포맷으로 변환합니다.
- 변환이 끝나면 `.m4a` 확장자로 파일을 다시 같은 S3 버킷에 업로드합니다.

## 준비 사항
- ffmpeg가 포함된 Lambda Layer를 연결해야 합니다. Layer 내 바이너리는 `/opt/ffmpeg/ffmpeg` 경로에 위치해야 하며, 그렇지 않으면 변환이 실패합니다.
- 함수가 접근하는 S3 버킷에 대한 `GetObject`/`PutObject` 권한을 가진 IAM 역할이 필요합니다.
- 변환 과정은 `/tmp` 디렉터리를 사용하므로 Lambda 임시 스토리지(기본 512MB) 확보를 확인하세요.

## 추가 참고
- 지역은 예제로 `ap-northeast-2`에 맞춰져 있으니 다른 리전을 사용하는 경우 코드에서 수정하십시오.
- ffmpeg 옵션을 조절해 비트레이트, 채널 수 등을 변경할 수 있습니다.
