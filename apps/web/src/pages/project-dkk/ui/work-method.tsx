'use client';

import { useId, useRef } from 'react';

function WorkMethodContent() {
  return (
    <ol className="list-decimal space-y-5 pl-5 text-sm leading-relaxed marker:font-semibold sm:text-base">
      <li className="space-y-1 pl-1">
        <h3 className="font-bold font-title">판본 선정</h3>
        <p>
          웹 자료를 조사하고 게임 파일을 정적으로 분석해 판본별 차이와 버그 수정 내역을 확인합니다.
          이를 바탕으로 버그 수정이 반영된 최신 빌드를 선정합니다. 유럽판·북미판·일본판 사이에
          차이가 없으면 일본판을 선택합니다.
        </p>
        <ul className="list-disc pl-5">
          <li>PAL 50Hz 기종에서는 유럽판을 비교 대상에서 제외합니다.</li>
        </ul>
      </li>
      <li className="space-y-1 pl-1">
        <h3 className="font-bold font-title">번역 기준</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            정식 발매된 동키콩 시리즈의 공식 한국어 번역 방식을 따르며, 원문은 일본어판을 기준으로
            삼습니다. 패치를 적용할 판본이 북미판이나 유럽판이어도 일본어판 원문에서 번역합니다.
          </li>
          <li>이 게임이 한국에 정식 발매됐다면 어떤 번역이었을지 신경 쓰며 작업합니다.</li>
          <li>
            정식 한국어판에서도 영어로 쓰는 「PRESS START」 같은 짧은 안내문은 원문 그대로 둡니다.
          </li>
        </ul>
      </li>
      <li className="space-y-2 pl-1">
        <h3 className="font-bold font-title">게임 제목의 선정</h3>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            『동키콩 리턴즈』의 국내 한국어판은 일본판 제목을 따릅니다. 북미판 제목은 『동키콩
            컨트리 리턴즈』입니다.
          </li>
          <li>
            『Donkey Kong Country: Tropical Freeze』는 국내에서도 영문 제목으로 발매되었습니다.
            일본판 제목은 『동키콩 트로피컬 프리즈』입니다.
          </li>
          <li>
            『슈퍼 동키콩』 1·2편은 2008년 국내 Wii 버추얼 콘솔에서 『동키콩 컨트리』와 『동키콩
            컨트리 2』로 발매되었습니다. 한국닌텐도는 현재 Nintendo Switch Online에서도 1~3편에
            『Donkey Kong Country』 계열의 영문 제목을 사용합니다.
          </li>
          <li>
            『동키콩 바난자』는 전 세계에서 같은 이름으로 발매되었습니다. 프로젝트 DKK는 한국어로
            발매된 『동키콩 리턴즈』의 사례를 따라 모든 게임의 제목을 일본판 기준으로 정합니다.
          </li>
        </ul>
      </li>
      <li className="space-y-2 pl-1">
        <h3 className="font-bold font-title">말투와 표기</h3>
        <p>『동키콩 리턴즈』와 『동키콩 바난자』의 공식 한국어 번역을 참고합니다.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            크랭키콩은 하게체를 쓰며, ‘자네’, ‘허허’, ‘할아비’처럼 캐릭터 특유의 표현을 살립니다.
          </li>
          <li>딕시콩, 디디콩, 킹크루루의 말투는 『동키콩 바난자』에서 확인한 표현을 따릅니다.</li>
          <li>
            낫표를 비롯한 문장부호를 어느 곳에 쓰고 생략하는지 공식 번역을 참고합니다.
            <p className="mt-1 text-ink-sub">
              『동키콩 리턴즈』에서는 원문에 마침표가 있는 곳에만 찍었고, 『동키콩 바난자』에서는
              마침표를 모두 생략했습니다. 낫표는 원문의 표기를 그대로 살렸습니다.
            </p>
          </li>
          <li>
            지명, 캐릭터와 적의 이름 등 고유명사는 한국닌텐도의 공식 표기가 확인되면 그대로 씁니다.
          </li>
          <li>
            안내문, 메뉴, 조작 지시문도 『동키콩 리턴즈』와 『동키콩 바난자』의 표현 방식을
            따릅니다.
            <p className="mt-1 text-ink-sub">
              지시문은 「~해라」 같은 명령형으로 쓰고, 조작 안내와 UI 문구는 원문의 높임 정도에 맞춰
              「~합니다」, 「~해 줘」 등으로 옮깁니다.
            </p>
          </li>
          <li>
            스테이지 이름은 일본판을 기본으로 삼습니다. 한국어로 뜻을 바로 이해하기 어려운 이름은
            『동키콩 리턴즈』의 사례처럼 북미판 이름을 참고합니다.
          </li>
          <li>
            국내 정식 발매된 『마리오 vs. 동키콩』은 북미판의 용어와 스테이지 이름을 우선합니다.
            프로젝트 DKK에서는 이 시리즈에도 일본판을 우선합니다.
          </li>
          <li>
            공식 말투가 확인되지 않은 캐릭터는 원문에서 드러나는 말투를 살려 옮깁니다. 후속작에서도
            같은 캐릭터의 말투를 일관되게 유지합니다.
          </li>
          <li>『동키콩 바난자』에서는 배경 텍스처에 있는 영문을 모두 원문 그대로 두었습니다.</li>
          <li>
            작업자가 모든 번역을 한 줄씩 검수하고 자연스러운 한국어 문장으로 읽히도록 최선을
            다합니다.
          </li>
        </ul>
      </li>
    </ol>
  );
}

export function ProjectDkkWorkMethod() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="mt-2 rounded-full border border-line bg-card px-4 py-2 font-semibold text-ink text-sm hover:border-ink-sub focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stamp"
      >
        작업 방식
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: 키보드로는 dialog의 기본 Escape 동작으로 닫는다. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            event.currentTarget.close();
          }
        }}
        onClose={() => buttonRef.current?.focus({ preventScroll: true })}
        className="m-auto w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl border border-line bg-paper p-0 text-ink shadow-xl backdrop:bg-black/55"
      >
        <div className="flex max-h-[min(86dvh,42rem)] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-4 border-line border-b px-4 py-3 sm:px-6">
            <h2 id={titleId} className="font-bold font-title text-xl sm:text-2xl">
              작업 방식
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-10 shrink-0 rounded-full border border-line px-3 text-sm hover:bg-card focus-visible:outline-2 focus-visible:outline-stamp"
            >
              닫기
            </button>
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain break-keep px-4 py-5 wrap-anywhere sm:px-6">
            <p className="mb-5 text-sm leading-relaxed sm:text-base">
              한글 패치는 한글이 가장 예쁘게 표시되도록 게임을 개조하고, 게임 진행에 영향을 주지
              않는 원본 버그를 수정합니다. 게임의 오리지널리티를 지키며, 그 외 어떠한 개조도 하지
              않습니다.
            </p>
            <WorkMethodContent />
          </div>
        </div>
      </dialog>
    </>
  );
}
