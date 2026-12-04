# video — 영상 코드 (리모션)

메롱 그린마일리지의 영상 2개를 Claude가 리모션(Remotion) 코드로 만들었습니다. 화면과 자막 모두 코드로 그렸고, 음성은 없습니다.

| 영상 | 장면 코드 | 길이 | 렌더 명령 |
|---|---|---|---|
| 트레일러 | `src/Trailer.tsx` | 54초 | `npm run render:trailer` → `out/trailer.mp4` |
| 만든 과정 소개 | `src/Process.tsx` | 2분 30초 | `npm run render:process` → `out/process.mp4` |

## 렌더 방법
```
cd video
npm install
npm run render:trailer
npm run render:process
```
- 영상에 쓰는 화면은 `public/img/`에 있습니다. 저장소의 `screenshots/` 폴더 이미지를 잘라서 만들었습니다.
- 크기 1280×720, 30fps. 장면을 고치고 싶으면 `src/` 파일의 문구와 길이(`sec(초)`)만 바꾸면 됩니다.
- 화면 미리보기: `npm run studio`
- `node_modules/`와 `out/`(렌더 결과)은 저장소에 올리지 않습니다.
