import React, { useState, useMemo } from 'react';
import { Download, Loader2, Trophy, TrendingUp, AlertTriangle, Users, Target, ArrowLeft } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import * as ReactDOMClient from 'react-dom/client';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { Document, Packer, Paragraph, AlignmentType, Table, TableRow, TableCell, TextRun, PageBreak, HeadingLevel, WidthType, BorderStyle } from 'docx';
import { saveAs } from 'file-saver';

import Report from './Report';

interface AIInsightsProps {
  data: any[];
  historicalData?: any[];
  passPercentage: number;
  onBack: () => void;
}

interface SubjectStats {
  subject: string;
  average: number;
  passRate: number;
  topScorer: {
    name: string;
    marks: number;
  };
  studentRankings: Array<{ name: string; marks: number }>;
  failureCount: number;
}

interface FailureCount {
  count: number;
  students: number;
}

interface AtRiskStudent {
  name: string;
  reason: string;
  severity: "high" | "medium";
}

const AIInsights: React.FC<AIInsightsProps> = ({ data, historicalData = [], passPercentage, onBack }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const calculateStats = () => {
    const subjects = Array.from(new Set(data.map(item => item.subject)));
    const totalStudents = new Set(data.map(item => item.name)).size;

    const subjectStats: SubjectStats[] = subjects.map(subject => {
      const subjectData = data.filter(item => item.subject === subject);
      const average = subjectData.reduce((acc, curr) => acc + curr.marks, 0) / subjectData.length;
      const passCount = subjectData.filter(item => item.marks >= passPercentage).length;
      const passRate = (passCount / subjectData.length) * 100;
      const topScorer = subjectData.length > 0 
        ? subjectData.reduce((prev, curr) => (prev.marks || 0) > (curr.marks || 0) ? prev : curr)
        : { name: 'N/A', marks: 0 };
      const failureCount = subjectData.filter(item => (Number(item.marks) || 0) < passPercentage).length;
      const studentRankings = subjectData.map(item => ({ name: item.name, marks: Number(item.marks) || 0 }));

      return {
        subject,
        average,
        passRate,
        topScorer: { name: topScorer.name, marks: topScorer.marks },
        studentRankings,
        failureCount
      };
    });

    if (subjectStats.length === 0) {
      return {
        totalStudents: 0,
        subjects: 0,
        subjectStats: [],
        bestSubject: { subject: 'N/A', passRate: 0, average: 0, failureCount: 0, studentRankings: [], topScorer: { name: 'N/A', marks: 0 } } as any,
        worstSubject: { subject: 'N/A', passRate: 0, average: 0, failureCount: 0, studentRankings: [], topScorer: { name: 'N/A', marks: 0 } } as any,
        overallTopScorer: { name: 'N/A', marks: 0 },
        failureCounts: [],
        distributionData: [],
        atRiskStudents: []
      };
    }

    const bestSubject = subjectStats.reduce((prev, curr) => (prev.passRate || 0) > (curr.passRate || 0) ? prev : curr);
    const worstSubject = subjectStats.reduce((prev, curr) => (prev.passRate || 0) < (curr.passRate || 0) ? prev : curr);
    const overallTopScorer = data.length > 0 
      ? data.reduce((prev, curr) => (Number(prev.marks) || 0) > (Number(curr.marks) || 0) ? prev : curr)
      : { name: 'N/A', marks: 0 };

    const studentFailures = new Map<string, number>();
    const uniqueStudents = Array.from(new Set(data.map(item => item.name)));

    uniqueStudents.forEach(student => {
      const studentData = data.filter(item => item.name === student);
      const failureCount = studentData.filter(item => item.marks < passPercentage).length;
      studentFailures.set(student, failureCount);
    });

    const failureCounts: FailureCount[] = [];
    const maxFailures = Math.max(...Array.from(studentFailures.values()));

    for (let i = 1; i <= maxFailures; i++) {
      const studentsWithFailures = Array.from(studentFailures.entries()).filter(([_, count]) => count === i).length;
      if (studentsWithFailures > 0) failureCounts.push({ count: i, students: studentsWithFailures });
    }

    // Correct Calculation for Distribution based on PER STUDENT average
    const uniqueStudentNames = Array.from(new Set(data.map(d => d.name)));
    const studentPerformance = uniqueStudentNames.map(name => {
      const studentRows = data.filter(d => d.name === name);
      const avg = studentRows.reduce((sum, row) => sum + row.marks, 0) / studentRows.length;
      const hasFailedSubject = studentRows.some(row => row.marks < passPercentage);
      return { name, avg, hasFailedSubject };
    });

    const overallPassCount = studentPerformance.filter(s => !s.hasFailedSubject).length;
    const overallFailCount = studentPerformance.filter(s => s.hasFailedSubject).length;

    const distributionData = [
      { name: 'Pass', value: overallPassCount, fill: '#10B981' },
      { name: 'Fail', value: overallFailCount, fill: '#EF4444' }
    ].filter(item => item.value > 0);

    const atRiskStudents: AtRiskStudent[] = [];

    uniqueStudentNames.forEach(name => {
      const studentRows = data.filter(d => d.name === name);
      const passedSubjectMarks = studentRows.filter(r => r.marks >= passPercentage).map(r => r.marks);
      const failedSubjects = studentRows.filter(r => r.marks < passPercentage);

      if (failedSubjects.length === 0) {
        const borderlineSubjects = studentRows.filter(r => r.marks >= passPercentage && r.marks <= passPercentage + 4);
        if (borderlineSubjects.length > 0) {
          atRiskStudents.push({
            name,
            reason: `Borderline passing in ${borderlineSubjects.map(s => s.subject).join(', ')}`,
            severity: "medium"
          });
        } else if (passedSubjectMarks.length > 0) {
          const maxMark = Math.max(...passedSubjectMarks);
          const minMark = Math.min(...passedSubjectMarks);
          if (maxMark - minMark >= 40) {
            atRiskStudents.push({
              name,
              reason: `High volatility (Max: ${maxMark}, Min: ${minMark})`,
              severity: "high"
            });
          }
        }
      }
    });

    return {
      totalStudents, subjects: subjects.length, subjectStats,
      bestSubject, worstSubject, overallTopScorer,
      failureCounts, distributionData,
      atRiskStudents: atRiskStudents.slice(0, 10)
    };
  };

  const stats = calculateStats();

  // Process Historical Data into comparison arrays
  const historicalComparisonData = useMemo(() => {
    if (historicalData.length === 0) return [];

    return stats.subjectStats.map(s => {
      const histSubjectData = historicalData.filter(item => item.subject === s.subject);
      let histPassRate = 0;
      if (histSubjectData.length > 0) {
        const passCount = histSubjectData.filter(item => item.marks >= passPercentage).length;
        histPassRate = (passCount / histSubjectData.length) * 100;
      }

      return {
        subject: s.subject.length > 12 ? s.subject.substring(0, 10) + '..' : s.subject,
        "Current Term": Number(s.passRate.toFixed(1)),
        "Previous Term": Number(histPassRate.toFixed(1))
      };
    });
  }, [historicalData, stats.subjectStats, passPercentage]);

  const radarData = stats.subjectStats.map((s: any) => ({
    subject: s.subject.length > 12 ? s.subject.substring(0, 10) + '..' : s.subject,
    ClassAverage: Number(s.average.toFixed(1)),
    TopScorer: s.topScorer.marks,
    fullMark: passPercentage ? passPercentage * 2.5 : 100
  }));

  const generateInsights = () => {
    const insights = [
      {
        icon: Trophy,
        title: "Strong Performance",
        description: `The class shows ${stats.bestSubject.passRate > 75 ? 'exceptional' : 'solid'} performance in ${stats.bestSubject.subject} with a ${stats.bestSubject.passRate.toFixed(1)}% pass rate.`,
        color: "text-green-600",
        bg: "bg-green-50"
      },
      {
        icon: AlertTriangle,
        title: "Needs Attention",
        description: `${stats.worstSubject.subject} requires focus, currently showing the lowest pass rate of ${stats.worstSubject.passRate.toFixed(1)}%.`,
        color: "text-red-600",
        bg: "bg-red-50"
      },
      {
        icon: Target,
        title: "Top Talent",
        description: `${stats.overallTopScorer.name} is the overall top performer, achieving a remarkable score of ${stats.overallTopScorer.marks}.`,
        color: "text-blue-600",
        bg: "bg-blue-50"
      },
      {
        icon: TrendingUp,
        title: "Class Average",
        description: `Subject averages range from ${stats.worstSubject.average.toFixed(1)} to ${stats.bestSubject.average.toFixed(1)}, showing performance variability.`,
        color: "text-violet-600",
        bg: "bg-violet-50"
      }
    ];
    return insights;
  };


  const renderReport = async (): Promise<string> => {
    return new Promise((resolve) => {
      const root = document.createElement('div');
      Object.assign(root.style, { width: '800px', position: 'absolute', left: '-9999px', top: '-9999px', backgroundColor: 'white' });
      document.body.appendChild(root);
      const instance = ReactDOMClient.createRoot(root);
      instance.render(<Report data={data} passPercentage={passPercentage} />);
      setTimeout(async () => {
        try {
          const canvas = await html2canvas(root, { scale: 2, logging: false, useCORS: true, backgroundColor: '#ffffff' });
          resolve(canvas.toDataURL('image/png'));
        } catch (e) {
          console.error('Report render error:', e);
          resolve('');
        } finally {
          instance.unmount();
          document.body.removeChild(root);
        }
      }, 800);
    });
  };

  const downloadPDF = async (): Promise<Blob> => {
    setIsGenerating(true);
    try {
      const imgData = await renderReport();
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      if (!imgData) {
        throw new Error('Failed to generate report image');
      }

      const imgProps = pdf.getImageProperties(imgData);
      const ratio = imgProps.width / imgProps.height;
      let targetHeight = pdfWidth / ratio;
      let targetWidth = pdfWidth;

      if (targetHeight > pdfHeight) {
        targetHeight = pdfHeight;
        targetWidth = pdfHeight * ratio;
      }

      pdf.addImage(imgData, 'PNG', (pdfWidth - targetWidth) / 2, 0, targetWidth, targetHeight);
      return pdf.output('blob');
    } finally {
      setIsGenerating(false);
    }
  };

  const generateExcelReport = async (): Promise<Blob> => {
    const wb = XLSX.utils.book_new();
    const wsData = [
      ['Executive Summary'], [],
      ['Metric', 'Value'],
      ['Total Students', stats.totalStudents],
      ['Best Subject', stats.bestSubject.subject],
      ['Worst Subject', stats.worstSubject.subject],
      [], ['Subject Performance'],
      ['Subject', 'Average', 'Pass Rate', 'Failures'],
      ...stats.subjectStats.map(s => [s.subject, s.average, s.passRate + '%', s.failureCount])
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, 'Summary');
    return new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/octet-stream' });
  };

  const generateDocxReport = async () => {
    setIsGenerating(true);
    try {
      const uniqueStudentNames = Array.from(new Set(data.map(d => d.name)));
      const studentPerformance = uniqueStudentNames.map(name => {
        const studentRows = data.filter(d => d.name === name);
        const total = studentRows.reduce((sum, row) => sum + row.marks, 0);
        const avg = total / studentRows.length;
        const failedAny = studentRows.some(row => row.marks < passPercentage);
        return { name, total, avg, failedAny, marks: studentRows };
      }).sort((a, b) => b.avg - a.avg);

      const passedStudents = studentPerformance.filter(s => !s.failedAny);
      const failedStudents = studentPerformance.filter(s => s.failedAny);
      const top3Overall = studentPerformance.slice(0, 3);
      const least3Overall = [...studentPerformance].filter(s => !s.failedAny).reverse().slice(0, 3);
      const justPassOverall = studentPerformance.filter(s => !s.failedAny && s.avg >= passPercentage && s.avg < passPercentage + 10);

      const tableHeader = (cells: string[]) => new TableRow({
        children: cells.map(cell => new TableCell({
          children: [new Paragraph({ text: cell, heading: HeadingLevel.HEADING_4 })],
          shading: { fill: "F2F2F2" }
        }))
      });

      const tableRow = (cells: string[]) => new TableRow({
        children: cells.map(cell => new TableCell({
          children: [new Paragraph({ text: cell })]
        }))
      });

      const sections = [];

      // --- PAGE 1: OVERALL PERFORMANCE ---
      const page1Children = [
        new Paragraph({
          text: "Academic Performance Report - Overall Class Summary",
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 }
        }),

        new Paragraph({ text: `Total Students: ${uniqueStudentNames.length}`, spacing: { after: 200 } }),
        new Paragraph({ text: `Total Passed (All Subjects): ${passedStudents.length}`, spacing: { after: 200 } }),
        new Paragraph({ text: `Total Failed (One or more subjects): ${failedStudents.length}`, spacing: { after: 400 } }),

        new Paragraph({ text: "Top 3 Scorers (Overall)", heading: HeadingLevel.HEADING_2, spacing: { after: 200 } }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            tableHeader(["Rank", "Student Name", "Average Percentage"]),
            ...top3Overall.map((s, i) => tableRow([`#${i + 1}`, s.name, s.avg.toFixed(2) + "%"]))
          ]
        }),

        new Paragraph({ text: "Least 3 Scorers (Passing Overall)", heading: HeadingLevel.HEADING_2, spacing: { before: 400, after: 200 } }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            tableHeader(["Rank (Bottom)", "Student Name", "Average Percentage"]),
            ...least3Overall.map((s, i) => tableRow([`#${i + 1}`, s.name, s.avg.toFixed(2) + "%"]))
          ]
        }),

        new Paragraph({ text: "Just Pass Students (Borderline)", heading: HeadingLevel.HEADING_2, spacing: { before: 400, after: 200 } }),
        new Paragraph({
          children: [
            new TextRun({
              text: justPassOverall.length > 0 ? justPassOverall.map(s => s.name).join(", ") : "None detected in the borderline range.",
            })
          ],
          spacing: { after: 400 }
        }),

        new PageBreak()
      ];

      // --- FURTHER PAGES: SUBJECT WISE ---
      const subjectPages: any[] = [];
      stats.subjectStats.forEach((sub, index) => {
        const sorted = [...sub.studentRankings].sort((a, b) => b.marks - a.marks);
        const subPassed = sorted.filter(s => s.marks >= passPercentage);
        const subFailed = sorted.filter(s => s.marks < passPercentage);
        const top3Sub = sorted.slice(0, 3);
        const least3Sub = subPassed.reverse().slice(0, 3);
        const justPassSub = sorted.filter(s => s.marks >= passPercentage && s.marks < passPercentage + 10);

        const pageChildren = [
          new Paragraph({
            text: `Subject Analysis: ${sub.subject}`,
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 400 }
          }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              tableHeader(["Metric", "Value"]),
              tableRow(["Average Percentage", sub.average.toFixed(2) + "%"]),
              tableRow(["Pass Percentage", sub.passRate.toFixed(1) + "%"]),
              tableRow(["Total Students", String(sorted.length)]),
              tableRow(["Passed Students", String(subPassed.length)]),
              tableRow(["Failed Students", String(subFailed.length)])
            ],
            spacing: { after: 400 }
          }),

          new Paragraph({ text: "Top 3 Scorers", heading: HeadingLevel.HEADING_3, spacing: { after: 200 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              tableHeader(["Rank", "Name", "Marks"]),
              ...top3Sub.map((s, i) => tableRow([`#${i + 1}`, s.name, String(s.marks)]))
            ],
            spacing: { after: 400 }
          }),

          new Paragraph({ text: "Least 3 Scorers (Passing)", heading: HeadingLevel.HEADING_3, spacing: { after: 200 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              tableHeader(["Rank", "Name", "Marks"]),
              ...least3Sub.map((s, i) => tableRow([`#${i + 1}`, s.name, String(s.marks)]))
            ],
            spacing: { after: 400 }
          }),

          new Paragraph({ text: "Just Pass Students", heading: HeadingLevel.HEADING_3, spacing: { after: 200 } }),
          new Paragraph({ text: justPassSub.length > 0 ? justPassSub.map(s => s.name).join(", ") : "None", spacing: { after: 400 } }),

          new Paragraph({ text: "Failed Students List", heading: HeadingLevel.HEADING_3, spacing: { after: 200 } }),
          new Paragraph({ text: subFailed.length > 0 ? subFailed.map(s => s.name).join(", ") : "None", spacing: { after: 400 } })
        ];

        if (index < stats.subjectStats.length - 1) {
          pageChildren.push(new PageBreak());
        }
        subjectPages.push(...pageChildren);
      });

      const doc = new Document({
        sections: [{
          properties: {
            page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } }
          },
          children: [...page1Children, ...subjectPages]
        }]
      });

      const blob = await Packer.toBlob(doc);
      saveAs(blob, "Class-Performance-Report.docx");
    } catch (e) {
      console.error('Docx generation error:', e);
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadReports = async (format: 'pdf' | 'docx') => {
    try {
      setIsGenerating(true);
      if (format === 'pdf') {
        const [pdfBlob, excelBlob] = await Promise.all([downloadPDF(), generateExcelReport()]);
        const zip = new JSZip();
        zip.file('student-achievement-report.pdf', pdfBlob);
        zip.file('summary-data.xlsx', excelBlob);
        const url = window.URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
        const a = document.createElement('a'); a.href = url; a.download = 'achievement-reports.zip';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
      } else if (format === 'docx') {
        await generateDocxReport();
      }
    } catch (e) { console.error(e); } finally { setIsGenerating(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Executive Summary</h1>
          <p className="text-gray-500 dark:text-gray-400">High-level performance insights for your project.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={generateDocxReport}
            disabled={isGenerating}
            className={`inline-flex items-center px-4 py-2 border border-violet-200 dark:border-violet-800 rounded-xl text-sm font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-900/20 hover:bg-violet-100 dark:hover:bg-violet-900/30 transition-colors ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            Export Word Report
          </button>
          <button
            onClick={onBack}
            className="inline-flex items-center px-4 py-2 border border-violet-200 dark:border-violet-800 rounded-xl text-sm font-medium text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-900/20 hover:bg-violet-100 dark:hover:bg-violet-900/30 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </button>

        </div>
      </div>

      {/* Hero Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between transition-colors duration-200">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Students</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{stats.totalStudents}</p>
          </div>
          <div className="h-10 w-10 bg-violet-50 dark:bg-violet-900/20 rounded-full flex items-center justify-center">
            <Users className="h-5 w-5 text-violet-600 dark:text-violet-400" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between transition-colors duration-200">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Subject Coverage</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{stats.subjects}</p>
          </div>
          <div className="h-10 w-10 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
            <Target className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between transition-colors duration-200">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Overall Best</p>
            <p className="text-lg font-bold text-gray-900 dark:text-white mt-1 truncate max-w-[120px]" title={stats.bestSubject.subject}>{stats.bestSubject.subject}</p>
            <p className="text-xs text-green-600 dark:text-green-400 font-medium">{stats.bestSubject.passRate.toFixed(0)}% Pass Rate</p>
          </div>
          <div className="h-10 w-10 bg-green-50 dark:bg-green-900/20 rounded-full flex items-center justify-center">
            <Trophy className="h-5 w-5 text-green-600 dark:text-green-400" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between transition-colors duration-200">
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Top Scorer</p>
            <p className="text-lg font-bold text-gray-900 dark:text-white mt-1 truncate max-w-[120px]" title={stats.overallTopScorer.name}>{stats.overallTopScorer.name}</p>
            <p className="text-xs text-violet-600 dark:text-violet-400 font-medium">{stats.overallTopScorer.marks} Marks</p>
          </div>
          <div className="h-10 w-10 bg-amber-50 dark:bg-amber-900/20 rounded-full flex items-center justify-center">
            <Award className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Subject Pass Rates</h3>
            {historicalData.length > 0 && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300">
                Historical Comparison Active
              </span>
            )}
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              {historicalData.length > 0 ? (
                <BarChart data={historicalComparisonData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.3} />
                  <XAxis dataKey="subject" fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} unit="%" />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(17, 24, 39, 0.9)', color: '#fff' }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Previous Term" fill="#9ca3af" radius={[4, 4, 0, 0]} opacity={0.6} />
                  <Bar dataKey="Current Term" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart data={stats.subjectStats}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.3} />
                  <XAxis dataKey="subject" fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} tick={{ fill: '#9ca3af' }} unit="%" />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(17, 24, 39, 0.9)', color: '#fff' }}
                  />
                  <Bar dataKey="passRate" fill="#8b5cf6" radius={[6, 6, 0, 0]} name="Pass Rate" />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dashboard Analytics - Radar Chart */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center justify-center">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 self-start">Class vs Top Scorer Profile</h3>
          <div className="h-80 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                <PolarGrid stroke="#374151" opacity={0.3} />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#9ca3af', fontSize: 10 }} />
                <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
                <Radar name="Class Average" dataKey="ClassAverage" stroke="#FBBF24" fill="#FBBF24" fillOpacity={0.4} />
                <Radar name="Top Scorer" dataKey="TopScorer" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} />
                <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(17, 24, 39, 0.9)', color: '#fff' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-2">
        {/* Dashboard Analytics - Donut Chart */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center justify-center h-[380px]">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 self-start">Performance Distribution</h3>
          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.distributionData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} strokeWidth={0} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(17, 24, 39, 0.9)', color: '#fff' }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  formatter={(value) => <span style={{ color: '#9CA3AF', fontWeight: 500, marginLeft: '5px' }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-center text-gray-500 dark:text-gray-400 mt-2">Overall breakdown based on weighted average</p>
        </div>



        {/* At-Risk Watchlist */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col h-[380px]">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Anomaly Watchlist</h3>
          <div className="space-y-3 flex-1 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-700">
            {stats.atRiskStudents.length > 0 ? (
              stats.atRiskStudents.map((student: any, idx: number) => (
                <div key={idx} className="flex flex-col p-3 bg-yellow-50 dark:bg-yellow-900/10 rounded-xl border border-yellow-100 dark:border-yellow-900/30">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle className={`h-4 w-4 ${student.severity === 'high' ? 'text-orange-500' : 'text-yellow-500'}`} />
                    <span className="font-bold text-gray-900 dark:text-white text-sm">{student.name}</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 ml-6">{student.reason}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-10 flex-col items-center justify-center h-full flex mt-6">
                <div className="h-12 w-12 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <TrendingUp className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <p className="text-gray-900 dark:text-white font-medium">Looking Good!</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">No significant performance anomalies detected.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Insights Grid */}
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mt-4">AI-Generated Insights</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {generateInsights().map((insight, idx) => (
          <div key={idx} className={`p-5 rounded-2xl border ${insight.bg} dark:bg-gray-800 border-gray-100 dark:border-gray-700`}>
            <div className={`p-2 rounded-lg inline-flex ${insight.color} dark:text-gray-200 bg-white dark:bg-gray-700 bg-opacity-60 mb-3`}>
              <insight.icon className="h-5 w-5" />
            </div>
            <h4 className={`font-bold ${insight.color} dark:text-white mb-1`}>{insight.title}</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{insight.description}</p>
          </div>
        ))}
      </div>


    </div>
  );
};

function Award({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="8" r="7" /><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" /></svg>
  )
}

export default AIInsights;