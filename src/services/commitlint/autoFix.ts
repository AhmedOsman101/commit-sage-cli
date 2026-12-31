export function autoFix(message: string): string {
  return message.replace(/\.\s*$/, "").trim();
}
export default { autoFix };
