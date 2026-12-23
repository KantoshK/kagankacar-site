// Silent web stub — sound effects are disabled for the minimalist web tool.
export function isSoundEnabled(): boolean {
  return false;
}

export function setSoundEnabled(_enabled: boolean): void {}

export const sound = {
  setEnabled(_enabled: boolean) {},
  playSuccessChime(_force?: boolean) {},
  playAlertChime(_force?: boolean) {},
  playBarcodeBeep(_force?: boolean) {},
  playClick(_force?: boolean) {},
};
