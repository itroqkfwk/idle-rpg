# 전사 로컬 렌더링 테스트

이 체크아웃에서 npm run dev 실행 후 127.0.0.1의 Vite 주소에 ?warrior=lab을 붙이면 비교 화면, ?warrior=battle을 붙이면 일반 전투 테스트를 연다. mode=png를 추가하면 원화로 시작한다. 일반 전투 오른쪽 아래의 전사 테스트에서 즉시 전환할 수 있다. 비교 화면은 로컬 저장 데이터를 읽거나 쓰지 않는다. 일반 전투는 해당 로컬 오리진의 기존 게임 저장 방식을 사용한다.

## 확인한 입력

작업 공간 기준 현재 입력 폴더는 ../knight-2d-review/warrior-right 이다. 오른쪽을 보는 머리·표정과 3종 검격은 이 작업본에 있고 이전 정면 원화와 모션은 warrior-clips에 보존되어 있다.

| 내용 | 입력 폴더 내 실제 경로 |
|---|---|
| 편집용 Blender 파일 | warrior-actions.blend |
| 투명 파츠 및 표정 | parts/*.png |
| 바인드 메시·UV·웨이트·본 | export/bind.json |
| 골격·검·양손·발 앵커 시계열 | export/Idle.json, Run.json, Attack1.json, Attack2.json, Attack3.json, Hit.json, Victory.json |
| 이전 비교 영상 및 통짜 원화 | ../warrior-clips/preview/Warrior.mp4, ../pose-review/source.png |

## 브라우저 에셋

tools/pack_warrior.py에 위 입력 폴더를 전달하면 public/warrior-lab을 재생성한다. 제작 시에만 Python, NumPy, Pillow를 사용한다. 브라우저는 하나의 PNG 아틀라스, 메시 정보, 프레임별 정점·본·앵커 좌표를 읽는다. 화면 좌표 보간은 animationClock의 rAF 시각을 사용한다. 전투 시간과 접촉은 기본 공격 이벤트에서 받는다. 기본 속도에서 120ms에 원본 클립의 132ms 접촉 자세를 표시한다. 2타 올려베기와 3타 내려베기도 각 전투 이벤트의 접촉 시간에 맞춘다. 신규 모드의 스킬 대체 스프라이트와 잔상에는 같은 방향의 guard.png를 사용한다. 기존 PNG 비교 모드는 원래 정면 아트를 사용한다.

이전 5클립 버전의 성능 측정은 Chrome의 새 프로필에서 각 모드별로 3.2초간 Run을 재생했다. 390×844는 DPR 2 모바일 에뮬레이션이다. CPU 제출 시간은 보간과 WebGL 명령 호출을 포함하며 비동기 GPU 완료 시간은 별도로 측정하지 않았다. 동작 전환 지연은 선택 이벤트에서 첫 공용 시계 상태 갱신까지의 시간이다.

전체 측정치와 브라우저 캡처는 작업 공간의 ../warrior-v36-qa/measurements.json, comparison.jpg, pc-battle.png, split-battle.png, mobile-battle.png에 있다. 기존 회귀 스위트 결과는 ../warrior-v36-qa/v30_regression.json에 있다.
