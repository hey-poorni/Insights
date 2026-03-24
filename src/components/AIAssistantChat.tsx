import React, { useState, useRef, useEffect } from 'react';
import { Send, X, User, Lightbulb, Settings, Terminal, ShieldCheck } from 'lucide-react';
// Gemini API temporarily disabled per user request
// import { askGemini } from '../lib/gemini';

interface Message {
  id: string;
  type: 'bot' | 'user';
  content: string;
  timestamp: Date;
}

interface ChatAssistantProps {
  data: any[];
  stats: any;
  passPercentage: number;
}

const AIAssistantChat: React.FC<ChatAssistantProps> = ({ data, stats, passPercentage }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [apiKey, setApiKey] = useState(import.meta.env.VITE_GEMINI_API_KEY || localStorage.getItem('GEMINI_API_KEY') || '');
  const [showConfig, setShowConfig] = useState(!apiKey);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'bot',
      content: `Hello! I am your EduInsights AI assistant. I've analyzed the current report data for ${stats.totalStudents} students. How can I help you understand these results today?`,
      timestamp: new Date()
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);


  const generateAIResponse = (query: string): string => {
    const q = query.toLowerCase();
    
    // 1. Top Performer
    if (q.includes('top performer') || q.includes('who is best') || q.includes('rank 1')) {
      return `Based on overall performance, **${stats.overallTopScorer.name}** is the top performer with a remarkable score of **${stats.overallTopScorer.marks}** marks. They have shown consistent excellence across all subjects.`;
    }

    // 2. Weakest Subject
    if (q.includes('weakest subject') || q.includes('worst subject') || q.includes('needs improvement')) {
      return `The subject that needs the most attention is **${stats.worstSubject.subject}**, which currently has the lowest pass rate of **${stats.worstSubject.passRate.toFixed(1)}%**. I recommend focusing on remedial sessions for this subject.`;
    }

    // 3. Best Subject
    if (q.includes('best subject') || q.includes('strongest subject')) {
      return `**${stats.bestSubject.subject}** is the strongest subject with an impressive **${stats.bestSubject.passRate.toFixed(1)}%** pass rate. The class seems to have a solid grasp of this curriculum.`;
    }

    // 4. Average Marks
    if (q.includes('average marks') || q.includes('class average')) {
      const avg = stats.subjectStats.reduce((acc: number, s: any) => acc + s.average, 0) / stats.subjects;
      return `The overall class average across all subjects is approximately **${avg.toFixed(1)}**. Subject averages range from **${stats.worstSubject.average.toFixed(1)}** to **${stats.bestSubject.average.toFixed(1)}**.`;
    }

    // 5. Comparison (Subject-wise or Student-wise)
    if (q.includes('compare') || q.includes('between')) {
      if (q.includes('subject')) {
        return `Comparing the top and bottom: **${stats.bestSubject.subject}** leads with ${stats.bestSubject.passRate.toFixed(1)}% pass rate, while **${stats.worstSubject.subject}** trails at ${stats.worstSubject.passRate.toFixed(1)}%. There is a performance gap of about **${(stats.bestSubject.passRate - stats.worstSubject.passRate).toFixed(1)}%**.`;
      }
      
      // Look for names in the query
      const names = data.map(d => d.name.toLowerCase());
      const mentionedNames = names.filter(name => q.includes(name));
      
      if (mentionedNames.length >= 2) {
        const s1 = data.find(d => d.name.toLowerCase() === mentionedNames[0]);
        const s2 = data.find(d => d.name.toLowerCase() === mentionedNames[1]);
        if (s1 && s2) {
          return `Comparing **${s1.name}** and **${s2.name}**:\n- ${s1.name}'s average: **${s1.marks}**\n- ${s2.name}'s average: **${s2.marks}**\n${s1.marks > s2.marks ? s1.name : s2.name} is performing better based on these records.`;
        }
      }
      
      return "To compare students, please mention their full names (e.g., 'Compare Amanda Hall and Andrew Ritter').";
    }

    // 6. Specific Student Query
    const names = data.map(d => d.name.toLowerCase());
    const mentionedStudent = names.find(name => q.includes(name));
    if (mentionedStudent) {
      const studentData = data.filter(d => d.name.toLowerCase() === mentionedStudent);
      const student = data.find(d => d.name.toLowerCase() === mentionedStudent);
      const subjectsText = studentData.map(d => `${d.subject}: ${d.marks}`).join(', ');
      return `Here is the performance report for **${student.name}**:\n- Subjects: ${subjectsText}\n- Status: ${student.marks >= passPercentage ? 'Passing' : 'Needs attention'}`;
    }

    // 7. Suggestions
    if (q.includes('suggestion') || q.includes('strategy') || q.includes('how to improve')) {
      return `Here are some actionable suggestions:\n- **Focus on ${stats.worstSubject.subject}:** Organize peer-to-peer tutoring for struggling students.\n- **Challenge Top Performers:** Provide advanced enrichment material for ${stats.overallTopScorer.name} and others in Distinction.\n- **Frequent Testing:** Short, low-stakes quizzes in weaker subjects could help identify specific gaps early.`;
    }

    // 8. Data scope check
    if (!q.includes('student') && !q.includes('mark') && !q.includes('subject') && !q.includes('score') && !q.includes('performance')) {
      return "I can help only with report-related queries. Please ask something related to student performance, subjects, or improvement strategies.";
    }

    return "I don't have enough specific data to answer that exact question yet, but based on the overall report, the class is performing at a steady pace with major strengths in " + stats.bestSubject.subject + ".";
  };

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages((prev: Message[]) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    // Provide the original, instant local response logic
    setTimeout(() => {
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: generateAIResponse(input),
        timestamp: new Date()
      };
      setMessages((prev: Message[]) => [...prev, aiResponse]);
      setIsTyping(false);
    }, 1000);
  };

  return (
    <>
      {/* Floating Chat Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 h-14 w-14 bg-violet-600 hover:bg-violet-700 text-white rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 transform hover:scale-110 z-40 ${isOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}`}
      >
        <img src="/logo.svg" alt="EduInsights AI" className="h-7 w-auto object-contain drop-shadow-md" />
        <div className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full border-2 border-white animate-pulse"></div>
      </button>

      {/* Chat Window */}
      <div className={`fixed bottom-6 right-6 w-[400px] h-[600px] bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 flex flex-col transition-all duration-500 transform z-50 overflow-hidden ${isOpen ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-10 opacity-0 scale-95 pointer-events-none'}`}>
        
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-indigo-600 p-4 text-white flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm border border-white/30 p-1">
              <img src="/logo.svg" alt="EduInsights" className="h-6 w-auto object-contain drop-shadow-sm" />
            </div>
            <div>
              <h3 className="font-bold text-sm">EduInsights AI</h3>
              <div className="flex items-center gap-1.5">
                <div className="h-2 w-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-[10px] text-violet-100 font-medium">Assistant Online</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setShowConfig(!showConfig)} className={`p-2 hover:bg-white/10 rounded-lg transition-colors ${showConfig ? 'bg-white/10' : ''}`} title="Gemini Settings">
                <Settings className="h-5 w-5" />
            </button>
            <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* API Key Configuration Layer */}
        {showConfig && (
          <div className="p-4 bg-violet-50 dark:bg-violet-900/10 border-b border-violet-100 dark:border-violet-900/20 animate-in slide-in-from-top duration-300">
            <div className="flex items-center gap-2 mb-2 text-violet-700 dark:text-violet-300">
                <ShieldCheck className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Gemini API Configuration</span>
            </div>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 mb-3 leading-relaxed">
                Unlock advanced reasoning by providing your <strong>Gemini 2.0 Flash</strong> API Key. The key is stored locally in your browser.
            </p>
            <div className="flex gap-2">
                <div className="relative flex-1">
                    <Terminal className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input 
                        type="password"
                        placeholder="Paste Gemini API Key..."
                        value={apiKey}
                        onChange={(e) => {
                             setApiKey(e.target.value);
                             localStorage.setItem('GEMINI_API_KEY', e.target.value);
                        }}
                        className="w-full pl-9 pr-4 py-2 bg-white dark:bg-gray-800 border border-violet-200 dark:border-violet-800 rounded-xl text-xs focus:ring-2 focus:ring-violet-500 outline-none dark:text-white"
                    />
                </div>
                <button 
                   onClick={() => setShowConfig(false)}
                   className="px-4 py-2 bg-violet-600 text-white rounded-xl text-xs font-bold hover:bg-violet-700 transition-colors"
                >
                    Save
                </button>
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50 dark:bg-gray-900/50 scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-700">
          {messages.map((msg: Message) => (
            <div key={msg.id} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex gap-2 max-w-[85%] ${msg.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`h-8 w-8 rounded-full flex-shrink-0 flex items-center justify-center mt-1 border overflow-hidden ${msg.type === 'user' ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 border-violet-200 dark:border-violet-800' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-sm p-1'}`}>
                  {msg.type === 'user' ? <User className="h-4 w-4" /> : <img src="/logo.svg" alt="AI" className="h-full w-full object-contain" />}
                </div>
                <div className={`p-3 rounded-2xl text-sm leading-relaxed shadow-sm ${msg.type === 'user' ? 'bg-violet-600 text-white rounded-tr-none' : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-100 dark:border-gray-700 rounded-tl-none'}`}>
                   {msg.content.split('\n').map((line: string, i: number) => (
                     <p key={i} className={i > 0 ? "mt-2" : ""}>
                        {line.startsWith('- ') ? (
                          <span className="flex items-start gap-2">
                             <Lightbulb className="h-3 w-3 mt-1 text-amber-500 flex-shrink-0" />
                             <span>{line.substring(2)}</span>
                          </span>
                        ) : (
                          // Simple bolding matching
                          line.split('**').map((part: string, index: number) => 
                            index % 2 === 1 ? <strong key={index} className="font-bold text-violet-600 dark:text-violet-400">{part}</strong> : part
                          )
                        )}
                     </p>
                   ))}
                  <span className={`text-[9px] block mt-1.5 opacity-50 ${msg.type === 'user' ? 'text-violet-100' : 'text-gray-500'}`}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex gap-2 max-w-[85%] flex-row">
                <div className="h-8 w-8 rounded-full bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center shadow-sm overflow-hidden p-1">
                  <img src="/logo.svg" alt="AI text" className="h-full w-full object-contain opacity-70" />
                </div>
                <div className="bg-white dark:bg-gray-800 p-3 rounded-2xl border border-gray-100 dark:border-gray-700 flex gap-1">
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestions Area */}
        <div className="p-2 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/20 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
          {['Who is top performer?', 'Weakest subject?', 'Average marks?', 'How to improve?'].map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => { setInput(suggestion); handleSend(); }}
              className="px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full text-xs text-gray-600 dark:text-gray-400 hover:border-violet-300 dark:hover:border-violet-700 hover:text-violet-600 dark:hover:text-violet-400 transition-colors shadow-sm"
            >
              {suggestion}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about the report..."
              className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 border-none rounded-xl text-sm focus:ring-2 focus:ring-violet-500 outline-none dark:text-white"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="h-10 w-10 bg-violet-600 text-white rounded-xl flex items-center justify-center hover:bg-violet-700 transition-colors disabled:opacity-50"
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
          <p className="text-[10px] text-center text-gray-400 mt-2">Answers based strictly on report data</p>
        </div>
      </div>
    </>
  );
};

export default AIAssistantChat;
