/**
 * 极小的事件总线：让"解题分步"面板和当前页面里的 InteractiveFigure 通信。
 * 同一时间页面上一般只有一个 figure，因此不用区分 channel。
 * 用法：
 *  - InteractiveFigure 在 mount 时 subscribe，回调里把 knob 滑到对应的 t；
 *  - SolutionPanel 里点击步骤时 emit 该步骤的 t。
 */
type Listener = (t: number) => void;

const listeners = new Set<Listener>();

export function subscribeFigureT(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function emitFigureT(t: number): void {
  for (const l of listeners) l(t);
}
