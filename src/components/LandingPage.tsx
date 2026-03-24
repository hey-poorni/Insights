import { useState, useEffect } from 'react';
import { ArrowRight, BarChart2, Shield, Zap, Sun, Moon, CheckCircle, TrendingUp, PieChart, FileText } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface LandingPageProps {
    onGetStarted: () => void;
}

export default function LandingPage({ onGetStarted }: LandingPageProps) {
    const { theme, toggleTheme } = useTheme();
    const [name, setName] = useState('');
    const [showNameInput, setShowNameInput] = useState(false);

    useEffect(() => {
        const storedName = localStorage.getItem('userName');
        if (storedName) {
            setName(storedName);
        }
    }, []);

    const handleContinue = () => {
        if (name.trim()) {
            localStorage.setItem('userName', name.trim());
            onGetStarted();
        }
    };

    const scrollToSection = (id: string) => {
        const element = document.getElementById(id);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
        }
    };
    return (
        <div className="min-h-screen bg-white dark:bg-gray-900 font-sans text-gray-900 dark:text-white transition-colors duration-200">
            {/* Navigation Bar */}
            <nav className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center gap-2">
                            <img src="/logo.svg" alt="EduInsights Logo" className="h-8 w-8" />
                            <span className="font-bold text-xl tracking-tight text-violet-600 dark:text-violet-400">EduInsights</span>
                        </div>

                        <div className="hidden md:flex items-center gap-8">
                            <button onClick={() => scrollToSection('home')} className="text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-violet-600 dark:hover:text-violet-400 transition-colors hover:scale-105 transform duration-200">Home</button>
                            <button onClick={() => scrollToSection('about')} className="text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-violet-600 dark:hover:text-violet-400 transition-colors hover:scale-105 transform duration-200">About Us</button>
                            <button onClick={() => scrollToSection('pages')} className="text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-violet-600 dark:hover:text-violet-400 transition-colors hover:scale-105 transform duration-200">Pages</button>

                            <button
                                onClick={toggleTheme}
                                className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors"
                            >
                                {theme === 'light' ? <Moon className="h-5 w-5 hover:rotate-12 transition-transform duration-300" /> : <Sun className="h-5 w-5 hover:rotate-90 transition-transform duration-300" />}
                            </button>
                        </div>

                        <button
                            onClick={onGetStarted}
                            className="md:hidden bg-violet-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-violet-700 transition-colors"
                        >
                            Get Started
                        </button>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <div id="home" className="relative overflow-hidden pt-16 pb-32 flex content-center items-center justify-center min-h-[calc(100vh-4rem)]">
                {/* Background Elements */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full z-0 pointer-events-none">
                    <div className="absolute top-20 left-10 w-72 h-72 bg-violet-200 dark:bg-violet-900/20 rounded-full blur-3xl opacity-30 animate-blob"></div>
                    <div className="absolute bottom-20 right-10 w-80 h-80 bg-blue-200 dark:bg-blue-900/20 rounded-full blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
                </div>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
                    <div className="flex justify-center mb-8">
                        <div className="p-4 bg-white dark:bg-gray-800 rounded-3xl shadow-xl shadow-violet-100 dark:shadow-none border border-violet-50 dark:border-gray-700 animate-fade-in-up">
                            <img src="/logo.svg" alt="EduInsights Logo" className="h-24 w-24 md:h-32 md:w-32" />
                        </div>
                    </div>

                    <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400 animate-slide-up">
                        Best Student Performance <br /> Intelligence Platform
                    </h1>

                    <p className="max-w-2xl mx-auto text-lg md:text-xl text-gray-500 dark:text-gray-400 mb-10 leading-relaxed animate-slide-up animation-delay-100">
                        Transform raw academic data into actionable insights. Identify trends, spot at-risk students, and visualize performance with our advanced analytics dashboard.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-slide-up animation-delay-200">
                        {showNameInput ? (
                            <div className="flex flex-col gap-4 w-full max-w-sm animate-fade-in-up">
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Enter your name"
                                        className="w-full px-6 py-4 rounded-xl border-2 border-violet-100 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:border-violet-500 focus:ring-0 outline-none transition-all"
                                        autoFocus
                                        onKeyDown={(e) => e.key === 'Enter' && handleContinue()}
                                    />
                                    {name.trim() && (
                                        <CheckCircle className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-green-500 animate-in fade-in zoom-in" />
                                    )}
                                </div>
                                <button
                                    onClick={handleContinue}
                                    disabled={!name.trim()}
                                    className={`w-full py-4 rounded-xl text-lg font-bold text-white transition-all transform btn-shine ${name.trim()
                                        ? 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:scale-105 shadow-lg shadow-violet-500/30 cursor-pointer'
                                        : 'bg-gray-300 dark:bg-gray-700 cursor-not-allowed'
                                        }`}
                                >
                                    Continue to Dashboard
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={() => setShowNameInput(true)}
                                className="inline-flex items-center justify-center px-8 py-4 border border-transparent text-lg font-bold rounded-xl text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-lg shadow-violet-500/30 transition-all transform hover:scale-105 btn-shine focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500"
                            >
                                Access Dashboard
                                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                            </button>
                        )}
                    </div>

                    {/* Feature Highlights */}
                    <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                        {[
                            { icon: BarChart2, title: "Deep Analytics", desc: "Comprehensive subject-wise breakdowns and performance trends." },
                            { icon: Zap, title: "Instant Processing", desc: "Upload huge datasets and get generated reports in seconds." },
                            { icon: Shield, title: "Secure & Private", desc: "Your student data is processed locally and never leaves your control." }
                        ].map((feature, idx) => (
                            <div key={idx} className="glass-card p-8 rounded-2xl hover:scale-105 transition-transform duration-300 hover:shadow-xl group">
                                <div className="h-12 w-12 bg-violet-100 dark:bg-violet-900/30 rounded-xl flex items-center justify-center text-violet-600 dark:text-violet-400 mb-6 group-hover:scale-110 transition-transform duration-300">
                                    <feature.icon className="h-6 w-6" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{feature.title}</h3>
                                <p className="text-gray-500 dark:text-gray-400 text-sm">{feature.desc}</p>
                            </div>
                        ))}
                    </div>

                    {/* About Us Section */}
                    <div id="about" className="mt-32 max-w-7xl mx-auto text-center animate-fade-in-up">
                        <h2 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-16 relative inline-block">
                            About Us
                            <span className="absolute bottom-0 left-0 w-full h-2 bg-violet-200 dark:bg-violet-900/50 -z-10 transform -rotate-1"></span>
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                            {[
                                {
                                    icon: TrendingUp,
                                    title: "Smart Performance Tracking",
                                    desc: "Our system continuously monitors and evaluates student performance across multiple subjects and assessments. It provides accurate tracking to ensure transparent academic evaluation."
                                },
                                {
                                    icon: PieChart,
                                    title: "Intelligent Data Analysis",
                                    desc: "Using advanced analytical models, the platform identifies performance patterns, highlights academic risks, and delivers actionable insights for improvement."
                                },
                                {
                                    icon: FileText,
                                    title: "Automated Report Generation",
                                    desc: "The system generates structured PDF and Excel reports with proper formatting, reducing manual effort and ensuring institutional efficiency."
                                }
                            ].map((item, idx) => (
                                <div key={idx} className="glass-card hover:bg-white dark:hover:bg-gray-800 transition-all duration-300 p-8 rounded-2xl hover:-translate-y-2 hover:shadow-2xl group border flex flex-col items-center text-center">
                                    <div className="h-16 w-16 bg-gradient-to-br from-violet-100 to-indigo-100 dark:from-violet-900/40 dark:to-indigo-900/40 rounded-full flex items-center justify-center text-violet-600 dark:text-violet-300 mb-6 group-hover:scale-110 transition-transform duration-300 shadow-inner">
                                        <item.icon className="h-8 w-8" />
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">{item.title}</h3>
                                    <p className="text-gray-500 dark:text-gray-400 leading-relaxed text-[15px]">{item.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Pages Section */}
                    <div id="pages" className="mt-32 max-w-6xl mx-auto text-left animate-slide-up pb-20">
                        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-10 flex items-center justify-center gap-3">
                            <span className="w-8 h-1 bg-violet-600 rounded-full"></span>
                            Platform Modules
                            <span className="w-8 h-1 bg-violet-600 rounded-full"></span>
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[
                                { title: "Dashboard", desc: "Displays a complete overview of institutional performance through interactive charts, donut charts, key metrics, and summarized student analytics. It provides quick insights into pass percentage, failure rates, and overall academic trends." },
                                { title: "Student Management", desc: "Allows administrators to add, update, delete, and manage student records efficiently. This module maintains structured academic data for accurate tracking and analysis." },
                                { title: "Subject Analysis", desc: "Provides detailed subject-wise performance evaluation. It identifies high-performing and low-performing subjects, analyzes pass/fail ratios, and highlights areas requiring academic improvement." },
                                { title: "Reports", desc: "Enables generation of structured performance reports in PDF and Excel formats. The reports include analytical summaries, subject breakdowns, and formatted results for institutional use." },
                                { title: "Reassessment", desc: "Displays a filtered list of students eligible for reassessment based on defined passing criteria. It shows the number of failed subjects and subject names to streamline the retest management process." }
                            ].map((page, idx) => (
                                <div
                                    key={idx}
                                    onClick={onGetStarted}
                                    className="relative overflow-hidden bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-2xl hover:border-violet-400 dark:hover:border-violet-500 transition-all duration-300 transform hover:scale-105 hover:-translate-y-2 cursor-pointer group btn-shine"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-r from-violet-600/0 to-violet-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                    <h3 className="relative z-10 text-xl font-bold text-gray-900 dark:text-white mb-3 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">{page.title}</h3>
                                    <p className="relative z-10 text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{page.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
