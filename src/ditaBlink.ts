// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
/** Short periodic blink shared by both Dita poses. */
export function ditaBlinking(time:number):boolean {
  const phase=((time%4.8)+4.8)%4.8;
  return phase>=4.62&&phase<4.76;
}
