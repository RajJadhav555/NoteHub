import React, { useState, useRef } from "react";
import { API_BASE_URL, getAuthHeaders, getAuthToken } from '../config/env';
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import { streamSSE } from "../lib/sseClient";
import {
  Brain,
  Sparkles,
  MessageSquare,
  Briefcase,
  User,
  Send,
  Star,
  Code,
  ChevronRight,
  ArrowLeft,
  CircleCheck as CheckCircle2,
  Clock,
  BookOpen,
  Square
} from "lucide-react/dist/esm/lucide-react";
import { careerAPI } from "../services/api";
import { useToast } from "../components/ToastProvider";

export function CareerGuidance({ userProfile }) {
  const { toast, confirm } = useToast();
  const [messages, setMessages] = useState<Array<{ type: string; content: string; timestamp: Date; isError?: boolean; isStreaming?: boolean }>>([
    {
      type: "ai",
      content: `Hello ${userProfile.name}! I'm your AI Career Advisor. I've analyzed your profile and I'm here to help guide your academic and career journey. With ${userProfile.points} points and rank #${userProfile.rank}, you're doing great! What would you like to explore today?`,
      timestamp: new Date(),
    },
  ]);

  // Fetch chat history when component mounts
  React.useEffect(() => {
    const fetchHistory = async () => {
      try {
        const token = getAuthToken();
        if (!token) return;
        
        const response = await fetch(`${API_BASE_URL}/chat-history/career`, {
          headers: getAuthHeaders(false)
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.history && data.history.length > 0) {
            const historyMessages = data.history.map(msg => ({
              type: msg.role === 'ai' ? 'ai' : 'user',
              content: msg.content,
              timestamp: msg.created_at || new Date()
            }));
            
            // Set history, but ensure the greeting is still at the top if we want, or just history
            // Wait, the default greeting is nice, let's keep it as the very first message
            setMessages(prev => {
              const defaultGreeting = {
                type: "ai",
                content: `Hello ${userProfile.name}! I'm your AI Career Advisor. I've analyzed your profile and I'm here to help guide your academic and career journey. With ${userProfile.points || 0} points and rank #${userProfile.rank || 0}, you're doing great! What would you like to explore today?`,
                timestamp: new Date(),
              };
              return [defaultGreeting, ...historyMessages];
            });
          }
        }
      } catch (err) {
        console.error("Failed to load chat history:", err);
      }
    };
    
    fetchHistory();
  }, [userProfile.name, userProfile.points, userProfile.rank]);
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [activeTab, setActiveTab] = useState("chat");
  const roadmapRef = useRef(null);

  // Roadmap Customization States
  const [selectedCareer, setSelectedCareer] = useState(null);
  const [selectedDuration, setSelectedDuration] = useState("6 Months");
  const [customWeeks, setCustomWeeks] = useState("");
  const [isGeneratingRoadmap, setIsGeneratingRoadmap] = useState(false);
  const [aiRoadmap, setAiRoadmap] = useState(null);
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);

  const clearChat = async () => {
    const ok = await confirm({
      title: "Clear Chat History",
      message: "Are you sure you want to clear your AI Career Advisor chat history?",
      confirmText: "Clear",
      danger: true,
    });
    if (ok) {
      try {
        const token = getAuthToken();
        if (token) {
          await fetch(`${API_BASE_URL}/chat-history/career`, {
            method: 'DELETE',
            headers: getAuthHeaders(false)
          });
        }
        setMessages([
          {
            type: "ai",
            content: `Hello ${userProfile.name}! I'm your AI Career Advisor. I've analyzed your profile and I'm here to help guide your academic and career journey. With ${userProfile.points || 0} points and rank #${userProfile.rank || 0}, you're doing great! What would you like to explore today?`,
            timestamp: new Date(),
          }
        ]);
      } catch (err) {
        console.error("Failed to clear chat history:", err);
      }
    }
  };

  const careerPaths = [
    {
      id: "sde",
      title: "Software Engineer",
      match: 95,
      description: "Build applications and systems using programming languages. High demand in tech giants and startups.",
      skills: ["Java", "Python", "React", "Node.js", "System Design"],
      salary: "₹6-15 LPA",
      color: "from-blue-500 to-cyan-500",
      roadmap: [
        {
          title: "Computer Science Fundamentals",
          duration: "Months 1-2",
          description: "Master the core concepts that define efficient coding.",
          topics: ["Data Structures & Algorithms", "gperftools", "Operating Systems", "Computer Networks"],
          resources: ["LeetCode", "CS50 by Harvard"]
        },
        {
          title: "Web Development Basics",
          duration: "Month 3",
          description: "Learn how the web works and build static sites.",
          topics: ["HTML5 & CSS3", "JavaScript (ES6+)", "Git & GitHub", "Responsive Design"],
          resources: ["MDN Web Docs", "FreeCodeCamp"]
        },
        {
          title: "Frontend Specialization",
          duration: "Months 4-5",
          description: "Create dynamic, interactive user interfaces.",
          topics: ["React.js", "Tailwind CSS", "State Management (Redux)", "API Integration"],
          resources: ["React.dev", "NoteHub React Guides"]
        },
        {
          title: "Backend & Databases",
          duration: "Months 6-7",
          description: "Power your applications with server-side logic.",
          topics: ["Node.js & Express", "PostgreSQL / MongoDB", "Authentication (JWT)", "RESTful APIs"],
          resources: ["FullStackOpen"]
        },
        {
          title: "System Design & Deployment",
          duration: "Month 8+",
          description: "Scale your apps for millions of users.",
          topics: ["Docker & CI/CD", "Cloud Basics (AWS)", "High Level Design", "Microservices"],
          resources: ["System Design Primer"]
        }
      ]
    },
    {
      id: "ds",
      title: "Data Scientist",
      match: 88,
      description: "Analyze complex data and build predictive models to drive decision making.",
      skills: ["Python", "Machine Learning", "Statistics", "SQL", "Pandas"],
      salary: "₹8-20 LPA",
      color: "from-purple-500 to-pink-500",
      roadmap: [
        {
          title: "Mathematics & Statistics",
          duration: "Months 1-2",
          description: "The foundation of all data science models.",
          topics: ["Linear Algebra", "Calculus", "Probability", "Descriptive Statistics"],
          resources: ["Khan Academy", "3Blue1Brown"]
        },
        {
          title: "Python for Data Science",
          duration: "Months 3-4",
          description: "Learn the primary language of data.",
          topics: ["Python Syntax", "NumPy & Pandas", "Matplotlib & Seaborn", "Data Cleaning"],
          resources: ["Kaggle Learn", "DataCamp"]
        },
        {
          title: "Machine Learning Basics",
          duration: "Months 5-6",
          description: "Teach computers to learn from data.",
          topics: ["Supervised Learning", "Unsupervised Learning", "Scikit-learn", "Model Evaluation"],
          resources: ["Andrew Ng's ML Course"]
        },
        {
          title: "Deep Learning & NLP",
          duration: "Months 7-8",
          description: "Advanced AI techniques.",
          topics: ["Neural Networks", "TensorFlow / PyTorch", "NLP Basics", "Computer Vision"],
          resources: ["fast.ai"]
        }
      ]
    },
    {
      id: "cloud",
      title: "Cloud Engineer",
      match: 82,
      description: "Design and manage scalable cloud infrastructure and DevOps pipelines.",
      skills: ["AWS", "Azure", "Docker", "Kubernetes", "Linux"],
      salary: "₹7-18 LPA",
      color: "from-orange-500 to-red-500",
      roadmap: [
        {
          title: "Linux & Scripting",
          duration: "Months 1-2",
          description: "Master the OS that powers the cloud.",
          topics: ["Linux Command Line", "Bash Scripting", "Networking Basics", "SSH & Security"],
          resources: ["LinuxJourney", "OverTheWire"]
        },
        {
          title: "Containerization",
          duration: "Months 3-4",
          description: "Package applications for consistency.",
          topics: ["Docker Fundamentals", "Docker Compose", "Container Registries"],
          resources: ["Docker Curriculum"]
        },
        {
          title: "Cloud Provider (AWS)",
          duration: "Months 5-6",
          description: "Learn the industry standard cloud platform.",
          topics: ["EC2 & S3", "IAM Security", "VPC Networking", "Lambda Serverless"],
          resources: ["AWS Certified Practitioner"]
        },
         {
          title: "Orchestration & IaC",
          duration: "Months 7-8",
          description: "Automate and scale infrastructure.",
          topics: ["Kubernetes", "Terraform", "Ansible", "CI/CD Pipelines"],
          resources: ["LearnK8s"]
        }
      ]
    },
  ];

  const chatAbortRef = useRef<AbortController | null>(null);
  const [checkedMilestones, setCheckedMilestones] = useState<Record<string, boolean>>({});

  const stopCareerStream = () => {
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    setIsTyping(false);
    setMessages((prev) =>
      prev.map((m, i) => (i === prev.length - 1 ? { ...m, isStreaming: false } : m))
    );
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isTyping) return;
    if (!userProfile.id) {
      toast.info("Please log in to chat with the AI Career Advisor.");
      return;
    }

    const userMessage = {
      type: "user",
      content: inputMessage,
      timestamp: new Date(),
    };

    const currentInput = inputMessage;
    setMessages((prev) => [
      ...prev,
      userMessage,
      { type: "ai", content: "", timestamp: new Date(), isStreaming: true },
    ]);
    setInputMessage("");
    setIsTyping(true);

    const controller = new AbortController();
    chatAbortRef.current = controller;

    try {
      await streamSSE({
        url: `${API_BASE_URL}/career/chat/stream`,
        body: { message: currentInput },
        signal: controller.signal,
        onChunk: (chunk) => {
          setMessages((prev) => {
            const next = [...prev];
            const last: any = next[next.length - 1];
            if (last && last.type === "ai") {
              next[next.length - 1] = { ...last, content: last.content + chunk };
            }
            return next;
          });
        },
        onDone: (payload) => {
          setMessages((prev) => {
            const next = [...prev];
            const last: any = next[next.length - 1];
            if (last && last.type === "ai") {
              next[next.length - 1] = {
                ...last,
                content: payload?.message || last.content || "I apologize, I couldn't process that request.",
                isStreaming: false,
              };
            }
            return next;
          });
        },
      });
    } catch (error: any) {
      if (error?.name === "AbortError") return;
      console.error("Career AI Error:", error);
      setMessages((prev) => {
        const next = [...prev];
        const last: any = next[next.length - 1];
        if (last && last.type === "ai" && !last.content) {
          next[next.length - 1] = {
            type: "ai",
            content: "Sorry, I'm having trouble connecting to the server. Please try again later.",
            timestamp: new Date(),
            isError: true,
            isStreaming: false,
          };
        } else if (last && last.type === "ai") {
          next[next.length - 1] = { ...last, isStreaming: false };
        }
        return next;
      });
    } finally {
      chatAbortRef.current = null;
      setIsTyping(false);
    }
  };

  const handleGenerateCustomRoadmap = async () => {
    if (!selectedCareer) return;
    
    setIsGeneratingRoadmap(true);
    setAiRoadmap("");
    setCheckedMilestones({});
    const duration = selectedDuration === "Custom Weeks" ? `${customWeeks} Weeks` : selectedDuration;
    
    try {
      const prompt = `Create a detailed ${duration} career roadmap for becoming a ${selectedCareer.title}. 
      Break it down into logical ${selectedDuration === "Custom Weeks" ? 'weekly' : 'monthly'} steps.
      For each step, provide: 1. Title, 2. Duration, 3. Description, 4. Key Topics, 5. Resources.
      Format the response as a clear, structured Markdown roadmap that I can render.
      Start with a brief encouraging sentence.`;
      
      await streamSSE({
        url: `${API_BASE_URL}/career/chat/stream`,
        body: { message: prompt, saveHistory: false, mode: 'roadmap' },
        onChunk: (chunk) => {
          setAiRoadmap((prev) => (prev || "") + chunk);
        },
        onDone: (payload) => {
          if (payload?.message) setAiRoadmap(payload.message);
        },
      });
    } catch (error) {
      console.error("Roadmap Generation Error:", error);
      toast.error("Failed to generate custom roadmap. Please try again.");
    } finally {
      setIsGeneratingRoadmap(false);
    }
  };

  const downloadRoadmapPDF = async () => {
    if (!roadmapRef.current || isDownloadingPDF) return;
    
    setIsDownloadingPDF(true);
    const rootEl = document.documentElement;
    const wasDark = rootEl.classList.contains('dark');
    const originalOverflow = roadmapRef.current.style.overflow;
    try {
      if (wasDark) rootEl.classList.remove('dark');
      roadmapRef.current.style.overflow = 'visible';
      
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf')
      ]);

      const canvas = await html2canvas(roadmapRef.current, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: '#ffffff',
        windowWidth: roadmapRef.current.scrollWidth,
        windowHeight: roadmapRef.current.scrollHeight
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      let heightLeft = pdfHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`NoteHub_${selectedCareer.title}_Roadmap.pdf`);
      toast.success("Roadmap PDF downloaded!");
    } catch (error) {
      console.error("PDF Generation Error:", error);
      toast.error("Error generating PDF. Please try again.");
    } finally {
      roadmapRef.current.style.overflow = originalOverflow;
      if (wasDark) rootEl.classList.add('dark');
      setIsDownloadingPDF(false);
    }
  };

  const renderContent = () => {
    if (activeTab === "chat") {
        return (
          <div className="grid grid-cols-1 gap-6">
            <div
              className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl overflow-hidden flex flex-col shadow-sm"
              style={{ height: "600px" }}
            >
              {/* Chat Header */}
              <div className="p-4 border-b border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/50 backdrop-blur-sm flex justify-between items-center">
                <h2 className="text-lg font-bold flex items-center font-heading text-stone-900 dark:text-white">
                  <Brain className="w-5 h-5 mr-2 text-purple-600 dark:text-purple-400" />
                  AI Career Advisor
                </h2>
                <button 
                  onClick={clearChat}
                  className="text-xs text-stone-500 hover:text-red-500 transition-colors"
                >
                  Clear Chat
                </button>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-stone-50 dark:bg-stone-950/30">
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    className={`flex ${
                      msg.type === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`flex items-start space-x-2 max-w-xl ${
                        msg.type === "user"
                          ? "flex-row-reverse space-x-reverse"
                          : ""
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm ${
                          msg.type === "user"
                            ? "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400"
                            : "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400"
                        }`}
                      >
                        {msg.type === "user" ? (
                          <User className="w-4 h-4" />
                        ) : (
                          <Brain className="w-4 h-4" />
                        )}
                      </div>
                      <div
                        className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm prose dark:prose-invert max-w-none ${
                          msg.type === "user"
                            ? "bg-indigo-600 text-white rounded-tr-sm"
                            : "bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-100 border border-stone-200 dark:border-stone-800 rounded-tl-sm"
                        }`}
                      >
                        {msg.type === 'user' ? (
                          <p>{msg.content}</p>
                        ) : (
                          <MarkdownRenderer
                            content={msg.content || ((msg as any).isStreaming ? "Thinking..." : "")}
                            isStreaming={Boolean((msg as any).isStreaming)}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Chat Input */}
              <div className="p-4 border-t border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/50">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                      placeholder={!userProfile.id ? "Please log in to chat with the AI Advisor..." : "Ask about skills, interview tips, or career paths..."}
                      disabled={isTyping || !userProfile.id}
                      className="flex-1 bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm shadow-sm disabled:opacity-50 text-stone-900 dark:text-white"
                    />
                    {isTyping ? (
                      <button
                        type="button"
                        onClick={stopCareerStream}
                        className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-3 rounded-xl transition-colors shadow-sm flex items-center gap-1.5 text-xs font-semibold"
                        title="Stop Generating"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        Stop
                      </button>
                    ) : (
                      <button
                        onClick={handleSendMessage}
                        disabled={!inputMessage.trim() || !userProfile.id}
                        className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-3 rounded-xl transition-colors shadow-sm flex items-center justify-center font-medium"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                  {!userProfile.id && (
                    <p className="text-xs text-red-500 mt-2 text-center">
                      You must be logged in to chat with the AI Career Advisor.
                    </p>
                  )}
                </div>
            </div>
          </div>
        );
    } 

    if (activeTab === "careers") {
        if (selectedCareer) {
            // RENDER DETAIL VIEW (ROADMAP)
            return (
                <div className="animate-fade-in-up">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                        <button 
                           onClick={() => { setSelectedCareer(null); setAiRoadmap(null); }}
                           className="flex items-center text-stone-500 hover:text-indigo-600 transition font-medium"
                        >
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Back to Career Paths
                        </button>

                        <div className="flex items-center gap-2">
                            {aiRoadmap && (
                                <button 
                                    onClick={downloadRoadmapPDF}
                                    disabled={isDownloadingPDF}
                                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg transition text-sm font-bold flex items-center gap-2 shadow-sm"
                                >
                                    {isDownloadingPDF ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            Generating PDF...
                                        </>
                                    ) : (
                                        <>
                                            <Briefcase className="w-4 h-4" />
                                            Download PDF
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Duration Configurator */}
                    <div className="bg-white dark:bg-stone-900 rounded-xl p-4 border border-stone-200 dark:border-stone-800 shadow-sm mb-6 flex flex-wrap items-center gap-4">
                        <span className="text-sm font-bold text-stone-900 dark:text-white flex items-center gap-2">
                            <Clock className="w-4 h-4 text-indigo-600" />
                            Target Duration:
                        </span>
                        <div className="flex bg-stone-100 dark:bg-stone-800 p-1 rounded-lg">
                            {["3 Months", "6 Months", "Custom Weeks"].map((d) => (
                                <button
                                    key={d}
                                    onClick={() => setSelectedDuration(d)}
                                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition ${
                                        selectedDuration === d 
                                        ? "bg-white dark:bg-stone-700 text-indigo-600 dark:text-white shadow-sm" 
                                        : "text-stone-500 hover:text-stone-900 dark:hover:text-stone-300"
                                    }`}
                                >
                                    {d}
                                </button>
                            ))}
                        </div>

                        {selectedDuration === "Custom Weeks" && (
                            <div className="flex items-center gap-2 mt-4 md:mt-0">
                                <input 
                                    type="number"
                                    min="1"
                                    max="52"
                                    value={customWeeks}
                                    onChange={(e) => setCustomWeeks(e.target.value)}
                                    placeholder="7"
                                    disabled={!userProfile.id}
                                    className="w-20 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                                />
                                <span className="text-sm text-stone-500">weeks</span>
                            </div>
                        )}
                        
                        <div className="flex flex-col items-end">
                            <button
                                onClick={handleGenerateCustomRoadmap}
                                disabled={isGeneratingRoadmap || (selectedDuration === "Custom Weeks" && !customWeeks) || !userProfile.id}
                                className="ml-auto bg-purple-100 hover:bg-purple-200 dark:bg-purple-900/30 dark:hover:bg-purple-900/50 text-purple-600 dark:text-purple-400 font-medium px-4 py-2 rounded-xl text-sm transition-colors flex items-center shadow-sm disabled:opacity-50 mt-4 md:mt-0"
                            >
                                {isGeneratingRoadmap ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mr-2" />
                                        Planning...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-4 h-4 mr-2" />
                                        Generate Custom Roadmap
                                    </>
                                )}
                            </button>
                            {!userProfile.id && (
                                <p className="text-xs text-red-500 mt-1">Login required</p>
                            )}
                        </div>
                    </div>

                    <div ref={roadmapRef} className="bg-white dark:bg-stone-900 rounded-xl p-8 border border-stone-200 dark:border-stone-800 shadow-sm relative overflow-hidden">
                        {aiRoadmap ? (
                            <div className="space-y-6">
                                {(() => {
                                    const milestoneHeadings = Array.from(aiRoadmap.matchAll(/^###\s+(.+)$/gm)).map((m) => m[1].trim());
                                    if (milestoneHeadings.length === 0) return null;
                                    const completedCount = milestoneHeadings.filter((h) => checkedMilestones[h]).length;
                                    return (
                                        <div className="p-4 rounded-xl bg-stone-50 dark:bg-stone-950/60 border border-stone-200/80 dark:border-stone-800">
                                            <div className="flex items-center justify-between mb-3">
                                                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                                    Interactive Milestone Tracker
                                                </span>
                                                <span className="font-mono text-xs tabular-nums text-stone-500">
                                                    {completedCount}/{milestoneHeadings.length} completed
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                {milestoneHeadings.map((heading) => {
                                                    const done = Boolean(checkedMilestones[heading]);
                                                    return (
                                                        <button
                                                            key={heading}
                                                            type="button"
                                                            onClick={() =>
                                                                setCheckedMilestones((prev) => ({
                                                                    ...prev,
                                                                    [heading]: !prev[heading],
                                                                }))
                                                            }
                                                            className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left text-xs font-medium transition ${
                                                                done
                                                                    ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 line-through"
                                                                    : "bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-200 hover:border-indigo-300"
                                                            }`}
                                                        >
                                                            <CheckCircle2 className={`w-4 h-4 shrink-0 ${done ? "text-emerald-500" : "text-stone-300 dark:text-stone-600"}`} />
                                                            <span className="truncate">{heading}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })()}
                                <MarkdownRenderer content={aiRoadmap} isStreaming={isGeneratingRoadmap} />
                            </div>
                        ) : (
                            <>
                                <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${selectedCareer.color} opacity-10 rounded-bl-full pointer-events-none`} />
                                
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10 mb-8">
                                    <div>
                                        <div className="flex items-center gap-3 mb-2">
                                            <h2 className="text-3xl font-bold text-stone-900 dark:text-white">{selectedCareer.title}</h2>
                                            <div className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full text-sm font-bold">
                                                {selectedCareer.match}% Match
                                            </div>
                                        </div>
                                        <p className="text-stone-500 dark:text-stone-400 max-w-2xl text-lg">
                                            {selectedCareer.description}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-sm text-stone-500 uppercase tracking-wide font-semibold">Avg Salary</div>
                                        <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{selectedCareer.salary}</div>
                                    </div>
                                </div>

                                {/* Roadmap Steps (Static Fallback) */}
                                <div className="relative">
                                    <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-stone-200 dark:bg-stone-800" />
                                    
                                    <div className="space-y-12 pb-12">
                                        {selectedCareer.roadmap.map((step, index) => (
                                            <div key={index} className="relative pl-24 group">
                                                <div className={`absolute left-[26px] top-0 w-4 h-4 rounded-full border-4 border-white dark:border-stone-900 ${
                                                    index === 0 ? "bg-emerald-500 ring-4 ring-emerald-500/20" : "bg-indigo-500"
                                                }`} />
                                                
                                                <div className="bg-white dark:bg-stone-100/5 rounded-xl border border-stone-200 dark:border-stone-800 p-6 shadow-sm hover:shadow-md transition-shadow">
                                                    <div className="flex flex-col md:flex-row md:items-center gap-4 mb-4">
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Step {index + 1}</span>
                                                                <span className="text-xs text-stone-400">•</span>
                                                                <div className="flex items-center text-stone-500 text-xs font-medium bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded">
                                                                    <Clock className="w-3 h-3 mr-1" />
                                                                    {step.duration}
                                                                </div>
                                                            </div>
                                                            <h3 className="text-xl font-bold text-stone-900 dark:text-white">{step.title}</h3>
                                                        </div>
                                                    </div>
                                                    
                                                    <p className="text-stone-600 dark:text-stone-400 mb-6 border-l-4 border-indigo-100 dark:border-indigo-900/50 pl-4 py-1 italic">
                                                        "{step.description}"
                                                    </p>
                                                    
                                                    <div className="grid md:grid-cols-2 gap-6">
                                                        <div>
                                                            <h4 className="font-bold text-sm text-stone-900 dark:text-white mb-3 flex items-center">
                                                                <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-500" />
                                                                What to Learn
                                                            </h4>
                                                            <div className="flex flex-wrap gap-2">
                                                                {step.topics.map((t, i) => (
                                                                    <span key={i} className="px-2 py-1 bg-stone-50 dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-xs rounded border border-stone-200 dark:border-stone-700">
                                                                        {t}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <h4 className="font-bold text-sm text-stone-900 dark:text-white mb-3 flex items-center">
                                                                <BookOpen className="w-4 h-4 mr-2 text-blue-500" />
                                                                Resources
                                                            </h4>
                                                            <ul className="space-y-1">
                                                                {step.resources.map((r, i) => (
                                                                    <li key={i} className="text-sm text-stone-500 dark:text-stone-400 flex items-center">
                                                                        <div className="w-1.5 h-1.5 rounded-full bg-stone-300 mr-2" />
                                                                        <a
                                                                            href={`https://www.google.com/search?q=${encodeURIComponent(r)}`}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline"
                                                                        >
                                                                            {r}
                                                                        </a>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            );
        }

        // RENDER LIST VIEW
        return (
            <div>
                <div className="mb-8 p-6 bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-800/30 rounded-xl">
                  <h2 className="text-2xl font-bold mb-2 font-heading text-stone-900 dark:text-white">
                    Recommended Career Paths
                  </h2>
                  <p className="text-stone-500 dark:text-stone-400">
                    Based on your profile, interests:{" "}
                    <span className="font-medium text-indigo-600 dark:text-indigo-400">{(userProfile.interests || []).join(", ")}</span>
                  </p>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {careerPaths.map((career, index) => (
                    <div
                      key={index}
                      onClick={() => setSelectedCareer(career)}
                      className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl p-6 shadow-sm hover:shadow-xl hover:border-indigo-300 dark:hover:border-indigo-700/50 transition group cursor-pointer transform hover:-translate-y-1"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div
                          className={`p-3 rounded-xl bg-gradient-to-br ${career.color} bg-opacity-10 text-white shadow-sm`}
                        >
                          <Code className="w-6 h-6" />
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-stone-900 dark:text-white">{career.match}%</div>
                          <div className="text-xs text-stone-500 font-medium uppercase tracking-wider">Match</div>
                        </div>
                      </div>

                      <h3 className="text-xl font-bold mb-2 text-stone-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex items-center">
                        {career.title}
                        <ChevronRight className="w-4 h-4 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </h3>
                      <p className="text-stone-500 dark:text-stone-400 text-sm mb-6 leading-relaxed line-clamp-2">
                        {career.description}
                      </p>

                      <div className="mb-6">
                        <div className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">
                          Key Skills
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {career.skills.slice(0, 3).map((skill, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-md text-xs font-medium text-stone-600 dark:text-stone-300"
                            >
                              {skill}
                            </span>
                          ))}
                          {career.skills.length > 3 && (
                              <span className="px-2.5 py-1 text-xs font-medium text-stone-400">+{career.skills.length - 3} more</span>
                          )}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-stone-100 dark:border-stone-800 flex justify-between items-center text-sm">
                        
                        <div className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded">
                          {career.salary}
                        </div>
                        <span className="text-indigo-600 font-medium text-xs">View Roadmap →</span>
                      </div>
                    </div>
                  ))}
                </div>
            </div>
        );
    }
    
    return null;
  };

  return (
    <div className="pt-16 min-h-screen bg-stone-50 dark:bg-stone-950">
      <div className="bg-white/80 dark:bg-stone-900/80 backdrop-blur-md border-b border-stone-200 dark:border-stone-800 sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
                <Brain className="w-7 h-7 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h1 className="text-2xl font-bold flex items-center font-heading text-stone-900 dark:text-white">
                  AI Career Guidance
                  <Sparkles className="w-5 h-5 ml-2 text-amber-400" />
                </h1>
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Personalized career planning powered by AI
                </p>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide">
          {[
            {
              id: "chat",
              label: "AI Chat",
              icon: <MessageSquare className="w-4 h-4" />,
            },
            {
              id: "careers",
              label: "Career Paths",
              icon: <Briefcase className="w-4 h-4" />,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setSelectedCareer(null); }}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-semibold whitespace-nowrap transition ${
                activeTab === tab.id
                  ? "bg-stone-900 dark:bg-white text-white dark:text-stone-900"
                  : "bg-white dark:bg-stone-800 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-800"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderContent()}
      </div>
    </div>
  );
}
