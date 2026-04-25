import React, { useMemo, useState } from 'react';
import { ArrowLeft, TrendingUp, TrendingDown, Minus, Trophy, AlertTriangle, Star } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';

interface CompareResultsProps {
  data: any[];
  historicalData: any[];
  passPercentage: number;
  onBack: () => void;
}

const normName = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

// Strip codes/numbers/parentheses to get the "core" subject name for fuzzy matching
const normSubject = (s: string) =>
  s.replace(/\(.*?\)/g, '')       // remove (100) etc.
   .replace(/^\d+\w*\s*[-–]?\s*/, '') // remove leading codes like "19AD41C - "
   .replace(/[-–]/g, ' ')
   .replace(/\s+/g, ' ')
   .toLowerCase()
   .trim();

// ── Parse preprocessed row-based data ────────────────────────────────────────
function parseRowBased(dataset: any[]) {
  const students: Record<string, Record<string, number>> = {};
  const subjects = new Set<string>();
  dataset.forEach(row => {
    const name = (row.name || row['Student Name'] || '').trim();
    if (!name) return;
    if (!students[name]) students[name] = {};
    const sub = String(row.subject);
    students[name][sub] = Number(row.marks) || 0;
    subjects.add(sub);
  });
  return { students, subjects: Array.from(subjects) };
}

// ── Parse raw column-based Excel data ────────────────────────────────────────
function parseColumnBased(dataset: any[]) {
  if (!dataset.length) return { students: {} as Record<string, Record<string, number>>, subjects: [] as string[] };

  const SKIP = new Set([
    'register number', 'student name', 'name', 'roll_number', 'roll no',
    'total', 'percentage', 'rank', 'status', 'sl.no.', 'sl.no', 'sl no',
    'reg.no', 'reg.no.', 'reg no', 's.no', 's.no.', 's no', 'sno',
    '__rownum__', 'id'
  ]);

  const subjectCols = Object.keys(dataset[0]).filter(k => {
    if (SKIP.has(k.toLowerCase().trim())) return false;
    // Check if at least one row has a numeric value for this column
    return dataset.some(row => {
      const v = row[k];
      return v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
    });
  });

  const students: Record<string, Record<string, number>> = {};
  dataset.forEach(row => {
    const name = (row['Student Name'] || row['name'] || row['Register Number'] || '').trim();
    if (!name) return;
    students[name] = {};
    subjectCols.forEach(sub => {
      students[name][sub] = Number(row[sub]) || 0;
    });
  });

  return { students, subjects: subjectCols };
}

const CompareResults: React.FC<CompareResultsProps> = ({
  data, historicalData, passPercentage, onBack
}) => {
  const [tab, setTab] = useState<'overview' | 'top' | 'subjects'>('overview');
  const [searchTerm, setSearchTerm] = useState('');

  const analysis = useMemo(() => {
    // ── Parse both datasets ────────────────────────────────────────────────
    const cur = parseRowBased(data);
    const isHistRow = historicalData.length > 0 &&
      'subject' in historicalData[0] &&
      'marks' in historicalData[0];
    const hist = isHistRow ? parseRowBased(historicalData) : parseColumnBased(historicalData);

    // Normalized name lookup for historical
    const histNorm: Record<string, Record<string, number>> = {};
    Object.entries(hist.students).forEach(([k, v]) => { histNorm[normName(k)] = v; });

    // ── Build student rows ─────────────────────────────────────────────────
    const studentRows: {
      name: string; currentTotal: number; histTotal: number | null;
      diff: number | null; currentSubjects: Record<string, number>;
      histSubjects: Record<string, number>;
    }[] = [];

    Object.entries(cur.students).forEach(([name, curSubs]) => {
      const histSubs = hist.students[name] ?? histNorm[normName(name)] ?? null;
      const curTotal = Object.values(curSubs).reduce((a, b) => a + b, 0);
      const histTotal = histSubs ? Object.values(histSubs).reduce((a, b) => a + b, 0) : null;
      studentRows.push({
        name, currentTotal: curTotal, histTotal,
        diff: histTotal !== null ? curTotal - histTotal : null,
        currentSubjects: curSubs,
        histSubjects: histSubs ?? {}
      });
    });
    studentRows.sort((a, b) => b.currentTotal - a.currentTotal);

    // ── Build subject-level comparison via fuzzy matching ───────────────────
    // Create normalized-key maps for subject lookup
    const curSubNormMap: Record<string, string> = {};
    cur.subjects.forEach(s => { curSubNormMap[normSubject(s)] = s; });
    const histSubNormMap: Record<string, string> = {};
    hist.subjects.forEach(s => { histSubNormMap[normSubject(s)] = s; });

    // Find paired subjects (fuzzy match by normalized name)
    const pairedSubjects: { curName: string; histName: string | null; label: string }[] = [];
    const matchedHistKeys = new Set<string>();

    cur.subjects.forEach(curSub => {
      const normKey = normSubject(curSub);
      const histSub = histSubNormMap[normKey] ?? null;
      if (histSub) matchedHistKeys.add(normSubject(histSub));
      // Create a short label
      const label = curSub.length > 35 ? curSub.substring(0, 32) + '...' : curSub;
      pairedSubjects.push({ curName: curSub, histName: histSub, label });
    });

    const subjectComparisons = pairedSubjects.map(pair => {
      const curVals = studentRows.map(s => s.currentSubjects[pair.curName] ?? 0);
      const curAvg = curVals.length ? curVals.reduce((a, b) => a + b, 0) / curVals.length : 0;

      let histAvg = 0;
      if (pair.histName) {
        const histVals = Object.values(hist.students)
          .map(s => s[pair.histName!] ?? 0)
          .filter(v => v > 0);
        histAvg = histVals.length ? histVals.reduce((a, b) => a + b, 0) / histVals.length : 0;
      }

      // Top/bottom for current term
      const sorted = [...studentRows].sort(
        (a, b) => (b.currentSubjects[pair.curName] ?? 0) - (a.currentSubjects[pair.curName] ?? 0)
      );

      return {
        subject: pair.label,
        'Current Term': Number(curAvg.toFixed(1)),
        'Previous Term': Number(histAvg.toFixed(1)),
        matched: pair.histName !== null,
        topScorer: sorted[0]?.name ?? '-',
        topMark: sorted[0]?.currentSubjects[pair.curName] ?? 0,
        bottomScorer: sorted[sorted.length - 1]?.name ?? '-',
        bottomMark: sorted[sorted.length - 1]?.currentSubjects[pair.curName] ?? 0
      };
    });

    // ── Pass rates ─────────────────────────────────────────────────────────
    const total = studentRows.length;
    const curAllPass = studentRows.filter(s =>
      Object.values(s.currentSubjects).every(m => m >= passPercentage)
    ).length;
    const histAllPass = studentRows.filter(s => {
      const vals = Object.values(s.histSubjects);
      return vals.length > 0 && vals.every(m => m >= passPercentage);
    }).length;

    const curPass = total ? ((curAllPass / total) * 100).toFixed(1) : '0';
    const histPass = total ? ((histAllPass / total) * 100).toFixed(1) : '0';

    // ── Top / bottom lists ─────────────────────────────────────────────────
    const top5 = studentRows.slice(0, 5);
    const bottom5 = [...studentRows].slice(-5).reverse();
    const withDiff = studentRows.filter(s => s.diff !== null);
    const topImprovers = [...withDiff].sort((a, b) => (b.diff ?? 0) - (a.diff ?? 0)).slice(0, 5);
    const topDecliners = [...withDiff].sort((a, b) => (a.diff ?? 0) - (b.diff ?? 0)).slice(0, 5);

    const matchedSubjectCount = pairedSubjects.filter(p => p.histName !== null).length;

    return {
      studentRows, subjectComparisons, curPass, histPass,
      top5, bottom5, topImprovers, topDecliners,
      totalStudents: total,
      histStudentCount: Object.keys(hist.students).length,
      matchedStudents: withDiff.length,
      matchedSubjectCount,
      totalCurrentSubjects: cur.subjects.length,
      totalHistSubjects: hist.subjects.length
    };
  }, [data, historicalData, passPercentage]);

  const filteredStudents = analysis.studentRows.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'top', label: 'Top / Bottom Scorers' },
    { id: 'subjects', label: 'Subject-wise' }
  ] as const;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Compare Results</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            <strong>{analysis.matchedStudents}</strong> / {analysis.totalStudents} students matched
            &nbsp;|&nbsp;
            <strong>{analysis.matchedSubjectCount}</strong> / {analysis.totalCurrentSubjects} subjects matched
          </p>
        </div>
        <button onClick={onBack} className="inline-flex items-center px-4 py-2 border border-violet-200 dark:border-violet-800 rounded-xl text-sm font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-900/20 hover:bg-violet-100 transition-colors">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Current Pass%', value: `${analysis.curPass}%`, sub: 'All subjects cleared', color: 'text-violet-600', bg: 'bg-violet-50 dark:bg-violet-900/20' },
          { label: 'Previous Pass%', value: `${analysis.histPass}%`, sub: 'Historical baseline', color: 'text-gray-600', bg: 'bg-gray-50 dark:bg-gray-900/20' },
          {
            label: 'Change', value: `${Number(analysis.curPass) >= Number(analysis.histPass) ? '+' : ''}${(Number(analysis.curPass) - Number(analysis.histPass)).toFixed(1)}%`,
            sub: Number(analysis.curPass) >= Number(analysis.histPass) ? 'Improved' : 'Declined',
            color: Number(analysis.curPass) >= Number(analysis.histPass) ? 'text-green-600' : 'text-red-600',
            bg: Number(analysis.curPass) >= Number(analysis.histPass) ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'
          },
          { label: 'Students Compared', value: `${analysis.matchedStudents}`, sub: `of ${analysis.totalStudents}`, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' }
        ].map((c, i) => (
          <div key={i} className={`${c.bg} p-5 rounded-2xl border border-gray-100 dark:border-gray-700`}>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">{c.label}</p>
            <p className={`text-3xl font-black ${c.color}`}>{c.value}</p>
            <p className="text-xs text-gray-500 mt-1">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-5 py-3 text-sm font-semibold rounded-t-xl border-b-2 transition-all ${
              tab === t.id ? 'border-violet-600 text-violet-700 dark:text-violet-300 bg-violet-50/50 dark:bg-violet-900/10' :
              'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: Overview */}
      {tab === 'overview' && (
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 min-h-[340px] flex flex-col">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Subject Average — Current vs Previous</h3>
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.subjectComparisons} margin={{ top: 10, right: 10, left: -20, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.3} />
                  <XAxis dataKey="subject" fontSize={9} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} angle={-30} textAnchor="end" interval={0} />
                  <YAxis fontSize={11} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} />
                  <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: 'rgba(17,24,39,0.9)', color: '#fff' }} />
                  <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Previous Term" fill="#9ca3af" radius={[4, 4, 0, 0]} opacity={0.6} />
                  <Bar dataKey="Current Term" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="w-full lg:w-80 bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col max-h-[500px]">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">Student Progress</h3>
            <input type="text" placeholder="Search students..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="w-full mb-3 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm dark:text-white outline-none focus:ring-2 focus:ring-violet-500 bg-gray-50 dark:bg-gray-900/50" />
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredStudents.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/30">
                  <div className="truncate pr-3 flex-1">
                    <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{s.name}</p>
                    <p className="text-xs text-gray-500">Cur: {s.currentTotal}{s.histTotal !== null && ` | Prev: ${s.histTotal}`}</p>
                  </div>
                  {s.diff !== null ? (
                    <span className={`flex items-center px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                      s.diff > 0 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      s.diff < 0 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                      'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {s.diff > 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : s.diff < 0 ? <TrendingDown className="w-3 h-3 mr-1" /> : <Minus className="w-3 h-3 mr-1" />}
                      {s.diff > 0 ? '+' : ''}{s.diff}
                    </span>
                  ) : <span className="text-xs text-gray-400 italic">No prev.</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: Top / Bottom Scorers */}
      {tab === 'top' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><Trophy className="w-5 h-5 text-amber-500" /> Top 5 — Current Term</h3>
            <div className="space-y-3">
              {analysis.top5.map((s, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30">
                  <span className="text-lg font-black text-amber-500 w-6 text-center">#{i + 1}</span>
                  <div className="flex-1 truncate"><p className="text-sm font-bold text-gray-900 dark:text-white truncate">{s.name}</p><p className="text-xs text-gray-500">Total: {s.currentTotal}</p></div>
                  {s.diff !== null && <span className={`text-xs font-bold ${s.diff > 0 ? 'text-green-500' : s.diff < 0 ? 'text-red-500' : 'text-gray-500'}`}>{s.diff > 0 ? '↑' : s.diff < 0 ? '↓' : '→'}{Math.abs(s.diff)}</span>}
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-red-500" /> Bottom 5 — Current Term</h3>
            <div className="space-y-3">
              {analysis.bottom5.map((s, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30">
                  <span className="text-lg font-black text-red-400 w-6 text-center">#{analysis.totalStudents - i}</span>
                  <div className="flex-1 truncate"><p className="text-sm font-bold text-gray-900 dark:text-white truncate">{s.name}</p><p className="text-xs text-gray-500">Total: {s.currentTotal}</p></div>
                  {s.diff !== null && <span className={`text-xs font-bold ${s.diff > 0 ? 'text-green-500' : s.diff < 0 ? 'text-red-500' : 'text-gray-500'}`}>{s.diff > 0 ? '↑' : s.diff < 0 ? '↓' : '→'}{Math.abs(s.diff)}</span>}
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-green-500" /> Most Improved</h3>
            <div className="space-y-3">
              {analysis.topImprovers.length > 0 ? analysis.topImprovers.map((s, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-green-50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/30">
                  <TrendingUp className="w-4 h-4 text-green-500 flex-shrink-0" />
                  <div className="flex-1 truncate"><p className="text-sm font-bold text-gray-900 dark:text-white truncate">{s.name}</p><p className="text-xs text-gray-500">{s.histTotal} → {s.currentTotal}</p></div>
                  <span className="text-sm font-black text-green-600">+{s.diff}</span>
                </div>
              )) : <p className="text-sm text-gray-400">No data to compare.</p>}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><TrendingDown className="w-5 h-5 text-red-500" /> Most Declined</h3>
            <div className="space-y-3">
              {analysis.topDecliners.length > 0 ? analysis.topDecliners.map((s, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30">
                  <TrendingDown className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <div className="flex-1 truncate"><p className="text-sm font-bold text-gray-900 dark:text-white truncate">{s.name}</p><p className="text-xs text-gray-500">{s.histTotal} → {s.currentTotal}</p></div>
                  <span className="text-sm font-black text-red-600">{s.diff}</span>
                </div>
              )) : <p className="text-sm text-gray-400">No data to compare.</p>}
            </div>
          </div>
        </div>
      )}

      {/* TAB: Subject-wise */}
      {tab === 'subjects' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {analysis.subjectComparisons.map((sub, i) => {
            const diff = sub['Current Term'] - sub['Previous Term'];
            return (
              <div key={i} className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-3">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white truncate flex-1" title={sub.subject}>{sub.subject}</h4>
                  {!sub.matched && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded font-bold">No prev. match</span>}
                </div>
                <div className="flex gap-4 mb-4">
                  <div className="flex-1 text-center p-2 rounded-xl bg-violet-50 dark:bg-violet-900/10">
                    <p className="text-xl font-black text-violet-700 dark:text-violet-300">{sub['Current Term']}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Current Avg</p>
                  </div>
                  <div className="flex-1 text-center p-2 rounded-xl bg-gray-100 dark:bg-gray-700/50">
                    <p className="text-xl font-black text-gray-600 dark:text-gray-300">{sub['Previous Term']}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Prev. Avg</p>
                  </div>
                  <div className={`flex-1 text-center p-2 rounded-xl ${diff > 0 ? 'bg-green-50 dark:bg-green-900/10' : diff < 0 ? 'bg-red-50 dark:bg-red-900/10' : 'bg-gray-50 dark:bg-gray-800'}`}>
                    <p className={`text-xl font-black ${diff > 0 ? 'text-green-600' : diff < 0 ? 'text-red-600' : 'text-gray-500'}`}>{diff > 0 ? '+' : ''}{diff.toFixed(1)}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Change</p>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 p-2 bg-amber-50 dark:bg-amber-900/10 rounded-lg">
                    <Star className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                    <span className="text-gray-500">Top:</span>
                    <span className="font-bold text-gray-900 dark:text-white truncate">{sub.topScorer}</span>
                    <span className="ml-auto font-black text-amber-600">{sub.topMark}</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 bg-red-50 dark:bg-red-900/10 rounded-lg">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                    <span className="text-gray-500">Low:</span>
                    <span className="font-bold text-gray-900 dark:text-white truncate">{sub.bottomScorer}</span>
                    <span className="ml-auto font-black text-red-500">{sub.bottomMark}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CompareResults;
