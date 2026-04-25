import React, { useMemo } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
    PieChart, Pie, Cell, Legend, Line, ComposedChart
} from 'recharts';

interface StudentData {
    [key: string]: any;
}

interface ReportProps {
    data: StudentData[];
    passPercentage: number;
}

const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * Math.PI / 180);
    const y = cy + radius * Math.sin(-midAngle * Math.PI / 180);

    if (percent < 0.05) return null;

    return (
        <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={9} fontWeight="bold">
            {`${(percent * 100).toFixed(0)}%`}
        </text>
    );
};

export default function Report({ data, passPercentage }: ReportProps) {
    const { subjects, students, comboData, stackSubjects } = useMemo(() => {
        if (!data || !data.length) return { subjects: [], students: [], comboData: [], stackSubjects: [] };

        // Check if data is in "long" format (array of {name, subject, marks}) 
        // or "wide" format (array of {Student Name, Subject1, Subject2...})
        const isLongFormat = 'subject' in data[0] && 'marks' in data[0];

        let rawSubjects: string[] = [];
        let studentsMapped: any[] = [];

        if (isLongFormat) {
            rawSubjects = Array.from(new Set(data.map((item: any) => item.subject)));
            const uniqueStudents = Array.from(new Set(data.map((item: any) => item.name)));

            studentsMapped = uniqueStudents.map(name => {
                const records = data.filter((d: any) => d.name === name);
                const row: any = {
                    name,
                    shortName: name ? String(name).split(' ')[0] : 'Student'
                };
                let total = 0;
                let highest = -1;
                let lowest = 999;

                records.forEach(r => {
                    const val = Number(r.marks) || 0;
                    row[r.subject] = val;
                    total += val;
                    if (val > highest) highest = val;
                    if (val < lowest) lowest = val;
                });

                return {
                    ...row,
                    total,
                    highest: highest === -1 ? 0 : highest,
                    lowest: lowest === 999 ? 0 : lowest,
                    avg: records.length ? total / records.length : 0
                };
            });
        } else {
            rawSubjects = Object.keys(data[0]).filter(k =>
                !['Register Number', 'Student Name', 'Total', 'Percentage', 'Rank', 'Status', 'name', 'shortName'].includes(k) &&
                typeof data[0][k] === 'number'
            );

            studentsMapped = data.map(s => {
                let total = 0;
                let highest = -1;
                let lowest = 999;
                rawSubjects.forEach(sub => {
                    const val = Number(s[sub]) || 0;
                    total += val;
                    if (val > highest) highest = val;
                    if (val < lowest) lowest = val;
                });
                const name = s['Student Name'] || s['Register Number'] || s['name'] || 'Student';
                return {
                    ...s,
                    name,
                    shortName: name ? String(name).split(' ')[0] : 'Student',
                    total,
                    highest: highest === -1 ? 0 : highest,
                    lowest: lowest === 999 ? 0 : lowest,
                    avg: rawSubjects.length ? total / rawSubjects.length : 0
                };
            });
        }

        // Sort by total and take top 7 for report clarity
        studentsMapped = studentsMapped.sort((a, b) => b.total - a.total).slice(0, 7);

        const top2 = studentsMapped.slice(0, 2);
        const combo = rawSubjects.map(sub => ({
            subject: sub,
            student1: top2[0] ? top2[0][sub] : 0,
            student2: top2[1] ? top2[1][sub] : 0,
            student1Name: top2[0] ? top2[0].name : 'Student 1',
            student2Name: top2[1] ? top2[1].name : 'Student 2'
        }));

        const stackSubjects = rawSubjects.slice(0, 5); // Show up to 5 subjects in stack
        return { subjects: rawSubjects, students: studentsMapped, comboData: combo, stackSubjects };
    }, [data]);

    if (!students.length) return null;

    const CHART_COLORS = ['#629DD1', '#8FC2DF', '#BDD5E1', '#A3A6A9', '#469C9E', '#4E5779', '#A4C3D2'];

    return (
        <div id="pdf-report-container" className="bg-[#F0F2F5] p-6 max-w-[800px] font-sans text-[#4A5568] mx-auto" style={{ width: '800px', margin: '0 auto', boxSizing: 'border-box' }}>
            <div className="bg-[#323A5B] text-center py-4 rounded-t-lg">
                <h1 className="text-white text-[22px] font-normal tracking-wide m-0">Student Achievement Data Report</h1>
            </div>

            <div className="bg-white p-6 shadow-sm rounded-b-lg border border-gray-200">
                <div className="mb-8 overflow-hidden border border-[#D1D5DB]">
                    <table className="w-full text-center text-[11px] border-collapse bg-white">
                        <thead className="bg-[#E9EDF4] text-[#4A5568] font-semibold">
                            <tr>
                                <th className="py-2.5 px-2 border border-[#D1D5DB] text-left">Name</th>
                                {subjects.map(s => <th key={s} className="py-2.5 px-2 border border-[#D1D5DB] font-medium">{s}</th>)}
                                <th className="py-2.5 px-2 border border-[#D1D5DB] font-bold bg-[#F3F4F6]">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((s, i) => (
                                <tr key={i} className={i % 2 === 0 ? 'bg-[#F9FAFB]' : 'bg-[#E9EDF4]'}>
                                    <td className="py-2.5 px-2 border border-[#D1D5DB] font-medium text-left">{s.shortName}</td>
                                    {subjects.map(sub => {
                                        const val = s[sub];
                                        const isFail = val !== undefined && passPercentage && val < passPercentage;
                                        return (
                                            <td key={sub} className={`py-2.5 px-2 border border-[#D1D5DB] ${isFail ? 'text-red-600 font-bold' : 'text-gray-700'}`}>
                                                {val !== undefined ? val : '-'}
                                            </td>
                                        );
                                    })}
                                    <td className="py-2.5 px-2 border border-[#D1D5DB] font-bold text-[#323A5B] bg-[#F3F4F6]">{s.total}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col mb-6">
                    <div className="h-[220px] w-full mb-1">
                        <BarChart width={752} height={220} data={students} margin={{ top: 0, right: 100, left: -20, bottom: 0 }} barCategoryGap="30%">
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                            <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                            <RechartsTooltip isAnimationActive={false} />
                            <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '10px', color: '#6B7280' }} iconType="square" />
                            {stackSubjects.map((sub, i) => (
                                <Bar key={sub} dataKey={sub} stackId="a" fill={CHART_COLORS[i % CHART_COLORS.length]} isAnimationActive={false} />
                            ))}
                        </BarChart>
                    </div>

                    <div className="w-full pl-[56px] pr-[100px] mt-2">
                        <table className="w-full text-center text-[10px] border-collapse">
                            <tbody>
                                <tr className="bg-[#E9EDF4]">
                                    <td className="py-1.5 px-1 border border-[#D1D5DB] font-bold text-left pl-2 text-[#4A5568] bg-[#D1D5DB] w-[70px]">Average</td>
                                    {students.map(s => <td key={s.name} className="py-1.5 px-1 border border-[#D1D5DB]">{s.avg.toFixed(2)}</td>)}
                                </tr>
                                <tr className="bg-white">
                                    <td className="py-1.5 px-1 border border-[#D1D5DB] font-bold text-left pl-2 text-[#4A5568] bg-[#D1D5DB]">Highest</td>
                                    {students.map(s => <td key={s.name} className="py-1.5 px-1 border border-[#D1D5DB]">{s.highest}</td>)}
                                </tr>
                                <tr className="bg-[#E9EDF4]">
                                    <td className="py-1.5 px-1 border border-[#D1D5DB] font-bold text-left pl-2 text-[#4A5568] bg-[#D1D5DB]">Lowest</td>
                                    {students.map(s => <td key={s.name} className="py-1.5 px-1 border border-[#D1D5DB]">{s.lowest}</td>)}
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="flex gap-4 mb-6 border-b border-t py-6 border-[#D1D5DB]">
                    <div className="flex-[0.8] h-[220px] border-r border-[#D1D5DB] pr-4">
                        <h3 className="text-center text-[13px] font-bold text-[#4A5568] mb-4">Total Score Distribution</h3>
                        <PieChart width={275} height={220}>
                            <Pie data={students} dataKey="total" nameKey="shortName" cx="50%" cy="50%" innerRadius="40%" outerRadius="75%" isAnimationActive={false} labelLine={false} label={renderCustomizedLabel}>
                                {students.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                ))}
                            </Pie>
                            <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ fontSize: '10px', color: '#6B7280' }} iconType="square" />
                        </PieChart>
                    </div>

                    <div className="flex-[1.2] h-[220px] pl-4">
                        <h3 className="text-center text-[13px] font-bold text-[#4A5568] mb-4">Subject Wise Comparison</h3>
                        <BarChart width={420} height={220} layout="vertical" data={students} margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                            <XAxis type="number" tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                            <YAxis dataKey="shortName" type="category" tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                            <RechartsTooltip isAnimationActive={false} />
                            <Legend align="right" verticalAlign="top" wrapperStyle={{ fontSize: '10px', paddingBottom: '10px', color: '#6B7280' }} iconType="square" />
                            {stackSubjects.slice(0, 3).map((sub, i) => (
                                <Bar key={sub} dataKey={sub} fill={CHART_COLORS[i % CHART_COLORS.length]} barSize={8} isAnimationActive={false} stackId="stack" />
                            ))}
                        </BarChart>
                    </div>
                </div>

                <div className="h-[250px] w-full mt-4">
                    <h3 className="text-center text-[13px] font-bold text-[#4A5568] mb-5">Subject Performance: {comboData.length > 0 ? `${comboData[0].student1Name} vs ${comboData[0].student2Name}` : ''}</h3>
                    <ComposedChart width={752} height={250} data={comboData} margin={{ top: 10, right: 20, left: -20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                        <XAxis dataKey="subject" tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                        <RechartsTooltip isAnimationActive={false} />
                        <Legend verticalAlign="top" wrapperStyle={{ fontSize: '10px', paddingBottom: '20px', color: '#6B7280' }} iconType="circle" />
                        <Bar dataKey="student1" name={comboData.length > 0 ? comboData[0].student1Name : 'Student 1'} fill="#8FC2DF" barSize={35} isAnimationActive={false} />
                        <Line type="monotone" dataKey="student2" name={comboData.length > 0 ? comboData[0].student2Name : 'Student 2'} stroke="#469C9E" strokeWidth={2} dot={{ r: 4, fill: '#fff', stroke: '#469C9E', strokeWidth: 2 }} isAnimationActive={false} />
                    </ComposedChart>
                </div>
            </div>
        </div>
    );
}
