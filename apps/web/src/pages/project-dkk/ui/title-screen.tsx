import './title-screen.css';

/** 타이틀 스크린샷을 받기 전까지 화면 슬롯의 비율과 안쪽 여백을 유지한다. */
export function TitleScreen() {
  return (
    <div className="dkk-title-screen relative grid aspect-[4/3] w-full place-items-center text-xs">
      <span className="flex flex-col items-center gap-2.5">
        <span
          aria-hidden="true"
          className="flex size-6 items-center justify-center border opacity-60"
        >
          <span className="size-2 border" />
        </span>
        타이틀 화면 준비 중
      </span>
    </div>
  );
}
