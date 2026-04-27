import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Shuffle, StepForward, Wand2 } from 'lucide-react';

type StepType = 'init' | 'compare' | 'swap' | 'pass_end' | 'done';

type BubbleStep = {
  type: StepType;
  array: number[];
  i: number;
  j: number;
  compared?: [number, number];
  swapped?: boolean;
  passSwapped?: boolean;
  sortedFromIndex: number;
  comparisonCount: number;
  swapCount: number;
  note: string;
  codeLine: number;
};

const codeLines = [
  'for i = 0 .. n-1:',
  '  swapped = false',
  '  for j = 0 .. n-i-2:',
  '    if a[j] > a[j+1]:',
  '      swap(a[j], a[j+1])',
  '      swapped = true',
  '  if swapped == false: break',
];

function clampInt(value: number, min: number, max: number) {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

function parseArrayInput(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false as const, error: '请输入一组整数，例如：5, 1, 4, 2' };
  const parts = trimmed.split(/[,\s]+/).filter(Boolean);
  const numbers: number[] = [];
  for (const p of parts) {
    const v = Number(p);
    if (!Number.isFinite(v)) return { ok: false as const, error: `无法解析：${p}` };
    numbers.push(clampInt(v, -999, 999));
  }
  if (numbers.length < 2) return { ok: false as const, error: '至少输入 2 个数字' };
  if (numbers.length > 30) return { ok: false as const, error: '最多支持 30 个数字（避免步骤过多）' };
  return { ok: true as const, value: numbers };
}

function makeRandomArray(length: number) {
  const len = clampInt(length, 2, 30);
  const arr: number[] = [];
  for (let k = 0; k < len; k += 1) {
    arr.push(Math.floor(Math.random() * 90) + 10);
  }
  return arr;
}

function buildBubbleSteps(input: number[], earlyExit: boolean) {
  const a = input.slice();
  const steps: BubbleStep[] = [];
  const n = a.length;
  let comparisons = 0;
  let swaps = 0;

  steps.push({
    type: 'init',
    array: a.slice(),
    i: 0,
    j: 0,
    sortedFromIndex: n,
    comparisonCount: comparisons,
    swapCount: swaps,
    note: '准备开始：每一轮结束后，当前最大值会“冒泡”到最右侧。',
    codeLine: 0,
  });

  for (let i = 0; i < n - 1; i += 1) {
    let passSwapped = false;
    const sortedFromIndex = n - i;

    steps.push({
      type: 'pass_end',
      array: a.slice(),
      i,
      j: 0,
      passSwapped,
      sortedFromIndex,
      comparisonCount: comparisons,
      swapCount: swaps,
      note: `开始第 ${i + 1} 轮：右侧 ${i} 个元素已确定不再参与比较。`,
      codeLine: 1,
    });

    for (let j = 0; j < n - i - 1; j += 1) {
      comparisons += 1;
      const compared: [number, number] = [j, j + 1];
      steps.push({
        type: 'compare',
        array: a.slice(),
        i,
        j,
        compared,
        sortedFromIndex,
        comparisonCount: comparisons,
        swapCount: swaps,
        note: `比较相邻元素 a[${j}]=${a[j]} 与 a[${j + 1}]=${a[j + 1]}。`,
        codeLine: 3,
      });

      if (a[j] > a[j + 1]) {
        const temp = a[j];
        a[j] = a[j + 1];
        a[j + 1] = temp;
        swaps += 1;
        passSwapped = true;
        steps.push({
          type: 'swap',
          array: a.slice(),
          i,
          j,
          compared,
          swapped: true,
          sortedFromIndex,
          comparisonCount: comparisons,
          swapCount: swaps,
          note: `发生交换：因为 ${temp} > ${a[j]}，所以交换它们的位置。`,
          codeLine: 4,
        });
      } else {
        steps.push({
          type: 'swap',
          array: a.slice(),
          i,
          j,
          compared,
          swapped: false,
          sortedFromIndex,
          comparisonCount: comparisons,
          swapCount: swaps,
          note: '无需交换：相邻顺序已经正确。',
          codeLine: 3,
        });
      }
    }

    steps.push({
      type: 'pass_end',
      array: a.slice(),
      i,
      j: n - i - 2,
      passSwapped,
      sortedFromIndex: n - i - 1,
      comparisonCount: comparisons,
      swapCount: swaps,
      note: passSwapped
        ? `第 ${i + 1} 轮结束：当前最大值已到达位置 ${n - i - 1}。`
        : `第 ${i + 1} 轮没有发生交换，数组已经有序。`,
      codeLine: passSwapped ? 0 : 6,
    });

    if (earlyExit && !passSwapped) {
      steps.push({
        type: 'done',
        array: a.slice(),
        i,
        j: 0,
        sortedFromIndex: 0,
        comparisonCount: comparisons,
        swapCount: swaps,
        note: '提前结束：本轮无交换，说明已经整体有序。',
        codeLine: 6,
      });
      return steps;
    }
  }

  steps.push({
    type: 'done',
    array: a.slice(),
    i: n - 1,
    j: 0,
    sortedFromIndex: 0,
    comparisonCount: comparisons,
    swapCount: swaps,
    note: '排序完成：所有元素已从小到大排列。',
    codeLine: 0,
  });

  return steps;
}

function formatArrayForInput(arr: number[]) {
  return arr.join(', ');
}

export default function BubbleSort() {
  const [arrayInput, setArrayInput] = useState('5, 1, 4, 2, 8, 3');
  const [inputError, setInputError] = useState<string | null>(null);
  const [earlyExit, setEarlyExit] = useState(true);
  const [speedMs, setSpeedMs] = useState(450);
  const [playing, setPlaying] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const timerRef = useRef<number | null>(null);

  const parsed = useMemo(() => parseArrayInput(arrayInput), [arrayInput]);

  const baseArray = useMemo(() => {
    if (!parsed.ok) return [5, 1, 4, 2];
    return parsed.value;
  }, [parsed]);

  const steps = useMemo(() => buildBubbleSteps(baseArray, earlyExit), [baseArray, earlyExit]);
  const currentStep = steps[Math.min(stepIndex, steps.length - 1)];

  const maxValue = useMemo(() => {
    const m = Math.max(...baseArray.map((v) => Math.abs(v)));
    return Math.max(1, m);
  }, [baseArray]);

  const isDone = currentStep?.type === 'done' || stepIndex >= steps.length - 1;

  useEffect(() => {
    setPlaying(false);
    setStepIndex(0);
  }, [arrayInput, earlyExit]);

  useEffect(() => {
    if (!playing) return;
    if (isDone) return;

    timerRef.current = window.setTimeout(() => {
      setStepIndex((v) => Math.min(v + 1, steps.length - 1));
    }, speedMs);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [playing, speedMs, steps.length, isDone]);

  useEffect(() => {
    if (!parsed.ok) setInputError(parsed.error);
    else setInputError(null);
  }, [parsed]);

  const compared = currentStep?.compared;
  const sortedFromIndex = currentStep?.sortedFromIndex ?? baseArray.length;

  const handleRandom = () => {
    const next = makeRandomArray(10);
    setArrayInput(formatArrayForInput(next));
  };

  const handleShuffle = () => {
    const a = baseArray.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    setArrayInput(formatArrayForInput(a));
  };

  const handleReset = () => {
    setPlaying(false);
    setStepIndex(0);
  };

  const handleStep = () => {
    if (isDone) return;
    setStepIndex((v) => Math.min(v + 1, steps.length - 1));
  };

  const handlePlayToggle = () => {
    if (isDone) {
      setStepIndex(0);
      setPlaying(true);
      return;
    }
    setPlaying((v) => !v);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">冒泡排序讲解</h1>
            <p className="text-gray-600 mt-2">
              通过“逐步比较相邻元素并交换”的过程，把最大值一轮轮“冒泡”到最右边。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRandom}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700"
              aria-label="生成随机数组"
            >
              <Wand2 className="w-4 h-4" />
              随机
            </button>
            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700"
              aria-label="打乱当前数组"
            >
              <Shuffle className="w-4 h-4" />
              打乱
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700"
              aria-label="重置到第 0 步"
            >
              <RotateCcw className="w-4 h-4" />
              重置
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-8 space-y-4">
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4">
              <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                <label className="flex-1">
                  <div className="text-sm font-medium text-gray-700 mb-1">数组（用逗号或空格分隔）</div>
                  <input
                    value={arrayInput}
                    onChange={(e) => setArrayInput(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                    placeholder="例如：5, 1, 4, 2"
                    aria-label="输入数组"
                  />
                </label>

                <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-gray-200">
                  <input
                    type="checkbox"
                    checked={earlyExit}
                    onChange={(e) => setEarlyExit(e.target.checked)}
                    className="h-4 w-4 accent-orange-500"
                    aria-label="启用提前结束优化"
                  />
                  <span className="text-sm text-gray-700">提前结束优化</span>
                </label>
              </div>

              {inputError && (
                <div className="mt-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                  {inputError}
                </div>
              )}
            </div>

            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePlayToggle}
                    disabled={!parsed.ok}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-medium disabled:opacity-50 disabled:hover:bg-orange-500"
                    aria-label={playing ? '暂停' : '播放'}
                  >
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {playing ? '暂停' : '播放'}
                  </button>
                  <button
                    type="button"
                    onClick={handleStep}
                    disabled={!parsed.ok || isDone}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 font-medium disabled:opacity-50"
                    aria-label="单步执行"
                  >
                    <StepForward className="w-4 h-4" />
                    单步
                  </button>

                  <div className="text-sm text-gray-600">
                    步骤 <span className="font-medium text-gray-900">{stepIndex + 1}</span> / {steps.length}
                  </div>
                </div>

                <label className="flex items-center gap-3">
                  <span className="text-sm text-gray-700 w-16">速度</span>
                  <input
                    type="range"
                    min={120}
                    max={1000}
                    step={10}
                    value={speedMs}
                    onChange={(e) => setSpeedMs(Number(e.target.value))}
                    className="w-48 accent-orange-500"
                    aria-label="播放速度"
                  />
                  <span className="text-sm text-gray-600 tabular-nums w-14">{speedMs}ms</span>
                </label>
              </div>

              <div className="mt-5">
                <div className="flex items-end gap-2 h-48 md:h-56">
                  {currentStep.array.map((v, idx) => {
                    const normalized = Math.abs(v) / maxValue;
                    const height = Math.max(12, Math.round(normalized * 100));
                    const isCompared = compared?.includes(idx) ?? false;
                    const isSorted = idx >= sortedFromIndex;
                    const bg = isCompared
                      ? 'bg-orange-500'
                      : isSorted
                        ? 'bg-emerald-500'
                        : 'bg-sky-500';

                    return (
                      <div key={`${idx}-${v}`} className="flex-1 flex flex-col items-center gap-2 min-w-0">
                        <div
                          className={`w-full rounded-xl ${bg} transition-all duration-300`}
                          style={{ height: `${height}%` }}
                          aria-label={`index ${idx} value ${v}`}
                          role="img"
                        />
                        <div className="text-xs text-gray-600 tabular-nums truncate w-full text-center">{v}</div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                    <div className="text-xs text-gray-500">比较次数</div>
                    <div className="text-lg font-semibold tabular-nums">{currentStep.comparisonCount}</div>
                  </div>
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                    <div className="text-xs text-gray-500">交换次数</div>
                    <div className="text-lg font-semibold tabular-nums">{currentStep.swapCount}</div>
                  </div>
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                    <div className="text-xs text-gray-500">轮次 / 指针</div>
                    <div className="text-lg font-semibold tabular-nums">
                      i={currentStep.i} j={currentStep.j}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4">
              <div className="text-sm font-semibold text-gray-900">当前解读</div>
              <div className="mt-2 text-sm text-gray-700 leading-relaxed">{currentStep.note}</div>
              <div className="mt-4 flex items-center gap-2 text-xs text-gray-600">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-orange-500" />
                  正在比较
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-emerald-500" />
                  已就位（右侧）
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded bg-sky-500" />
                  未确定
                </span>
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4">
              <div className="text-sm font-semibold text-gray-900">伪代码</div>
              <div className="mt-3 bg-gray-50 border border-gray-200 rounded-xl p-3 font-mono text-xs leading-relaxed overflow-auto">
                {codeLines.map((line, idx) => {
                  const active = idx === currentStep.codeLine;
                  return (
                    <div
                      key={line}
                      className={`px-2 py-1 rounded ${active ? 'bg-orange-100 text-orange-900' : 'text-gray-700'}`}
                    >
                      <span className="inline-block w-5 text-gray-400 select-none">{idx + 1}</span>
                      {line}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4">
              <div className="text-sm font-semibold text-gray-900">你应该记住的两句话</div>
              <ul className="mt-2 text-sm text-gray-700 list-disc pl-5 space-y-1">
                <li>每一轮结束后，最大值都会移动到最右侧的“已就位区”。</li>
                <li>如果一整轮都没有交换，说明数组已经整体有序，可以提前结束。</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
