const hangulCharacters = 'ㄱ-ㅣ가-힣';
const nonHangul = new RegExp(`[^${hangulCharacters}]`, 'gu');

export const COMMENT_NICKNAME_MAX_LENGTH = 10;
export const COMMENT_NICKNAME_PATTERN = `[${hangulCharacters}]{1,${COMMENT_NICKNAME_MAX_LENGTH}}`;

export function cleanCommentNickname(value: string): string {
  return value.normalize('NFC').replace(nonHangul, '').slice(0, COMMENT_NICKNAME_MAX_LENGTH);
}
