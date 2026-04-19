import React, { useState, useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { extractTextFromPDF } from '../../services/pdf';
import { generateTLDR, generateBSReport, chatWithDocumentStream } from '../../services/gemini';
import ReactMarkdown from 'react-markdown';
import { Loader2, FileText, MessageSquare, Coffee, AlertTriangle, X, Send } from 'lucide-react';
import { PdfViewer } from './PdfViewer';

export const PaperReader: React.FC = () => {
  const { mode, setMode, readingTime, incrementReadingTime, isBannedFromResearch, banFromResearch, sanity, setSanity } = useGameStore();
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [opacity, setOpacity] = useState<number>(0.9);
  const [extractedText, setExtractedText] = useState<string>('');
  const [aiResponse, setAiResponse] = useState<string>('');
  const [question, setQuestion] = useState<string>('');
  const [chatHistory, setChatHistory] = useState<{role: string, content: string}[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [showWarning, setShowWarning] = useState<boolean>(false);
  const [extensionMessage, setExtensionMessage] = useState<string>('');

  useEffect(() => {
    if (mode !== 'paper_reader' || isBannedFromResearch) return;

    const interval = setInterval(() => {
      incrementReadingTime();
      // Drain sanity: 1 point every 5 seconds
      const currentReadingTime = useGameStore.getState().readingTime;
      if (currentReadingTime % 5 === 0) {
        const currentSanity = useGameStore.getState().sanity;
        if (currentSanity > 0) {
          useGameStore.getState().setSanity(currentSanity - 1);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [mode, isBannedFromResearch, incrementReadingTime]);

  useEffect(() => {
    if (readingTime === 3600) {
      setShowWarning(true);
    } else if (readingTime >= 7200 && !isBannedFromResearch) {
      banFromResearch();
    }
  }, [readingTime, isBannedFromResearch, banFromResearch]);

  if (mode !== 'paper_reader') return null;

  const isLowSanity = sanity < 30;

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? `${h}h ` : ''}${m}m ${s}s`;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isBannedFromResearch) return;
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
      setAiResponse('正在解析 PDF 内容，请稍候...');
      setIsProcessing(true);
      try {
        const text = await extractTextFromPDF(file);
        setExtractedText(text);
        setAiResponse('解析完成！点击下方按钮让 AI 帮你读论文。');
      } catch (err) {
        setAiResponse('解析 PDF 失败。');
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleTLDR = async () => {
    if (!extractedText) return;
    setIsProcessing(true);
    setChatHistory([]);
    setAiResponse('正在生成一键总结...');
    const res = await generateTLDR(extractedText);
    setAiResponse(res);
    setIsProcessing(false);
  };

  const handleBSReport = async () => {
    if (!extractedText) return;
    setIsProcessing(true);
    setChatHistory([]);
    setAiResponse('正在生成糊弄学汇报...');
    const res = await generateBSReport(extractedText);
    setAiResponse(res);
    setIsProcessing(false);
  };

  const formatChatHistory = (history: {role: string, content: string}[]) => {
    return history.map(msg => `**${msg.role === 'user' ? '你' : 'AI'}**: ${msg.content}`).join('\n\n---\n\n');
  };

  const handleAskQuestion = async () => {
    if (!extractedText || !question.trim()) return;
    setIsProcessing(true);
    
    const currentQuestion = question;
    setQuestion('');
    
    const newHistory = [...chatHistory, { role: 'user', content: currentQuestion }];
    setChatHistory(newHistory);
    
    let currentResponse = '';
    setAiResponse(formatChatHistory(newHistory) + '\n\n---\n\n**AI**: 正在思考...');
    
    try {
      const stream = chatWithDocumentStream(extractedText, chatHistory, currentQuestion);
      for await (const chunk of stream) {
        currentResponse += chunk;
        setAiResponse(formatChatHistory(newHistory) + `\n\n---\n\n**AI**: ${currentResponse}`);
      }
      setChatHistory([...newHistory, { role: 'model', content: currentResponse }]);
    } catch (e) {
      setAiResponse(formatChatHistory(newHistory) + `\n\n---\n\n**AI**: 出错了，请重试。`);
    }
    
    setIsProcessing(false);
  };

  const handleUseExtensionCard = () => {
    const { inventory, updateInventory, unbanFromResearch } = useGameStore.getState();
    const cardIndex = inventory.findIndex(item => item && item.id === 21);
    
    if (cardIndex !== -1) {
      const item = inventory[cardIndex]!;
      if (item.count > 1) {
        updateInventory(cardIndex, { ...item, count: item.count - 1 });
      } else {
        updateInventory(cardIndex, null);
      }
      unbanFromResearch();
      setExtensionMessage('');
    } else {
      setExtensionMessage('你没有加时卡！请在村民交易市场的材料区购买。');
      setTimeout(() => setExtensionMessage(''), 3000);
    }
  };

  const closeReader = () => {
    setMode('playing');
    document.querySelector('canvas')?.requestPointerLock();
  };

  return (
    <div 
      className={`absolute inset-0 z-50 flex items-center justify-center font-sans p-8 transition-all duration-1000 ${isLowSanity ? 'backdrop-blur-xl bg-red-900/40' : ''}`}
      style={{ backgroundColor: `rgba(0, 0, 0, ${opacity * 0.8})`, imageRendering: 'pixelated' }}
    >
      {showWarning && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80">
          <div className="bg-[#c6c6c6] p-8 max-w-md text-center border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] shadow-[inset_0_0_0_2px_#8b8b8b]">
            <Coffee className="w-16 h-16 text-[#3f3f3f] mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-[#aa0000] mb-4" style={{ textShadow: '1px 1px 0px #fff' }}>温馨提示：你已看了一小时</h2>
            <p className="text-[#3f3f3f] font-bold mb-6">科研是老板的，命是自己的。建议闭上眼睛，去喝杯水。如果强行继续，满2小时将触发终极惩罚！</p>
            <button 
              onClick={() => setShowWarning(false)}
              className="bg-[#c6c6c6] text-black px-6 py-2 font-bold border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white"
            >
              我知道了，我再看一小会儿
            </button>
          </div>
        </div>
      )}

      <div className="bg-[#c6c6c6] w-full h-full flex flex-col border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] shadow-[inset_0_0_0_2px_#8b8b8b]">
        {/* Header */}
        <div className="h-16 border-b-4 border-[#555] flex items-center justify-between px-6 bg-[#c6c6c6]">
          <div className="flex items-center gap-6">
            <h1 className="text-2xl font-bold text-[#3f3f3f] flex items-center gap-2" style={{ textShadow: '2px 2px 0px #fff' }}>
              <Coffee className="w-6 h-6 text-[#3f3f3f]" />
              反内卷科研助手
            </h1>
            {!isBannedFromResearch && (
              <div className="relative overflow-hidden inline-block">
                <button className="bg-[#c6c6c6] text-black px-4 py-1 font-bold border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white">
                  Upload PDF
                </button>
                <input 
                  type="file" 
                  accept="application/pdf" 
                  onChange={handleFileUpload}
                  className="absolute left-0 top-0 right-0 bottom-0 opacity-0 cursor-pointer"
                />
              </div>
            )}
            <div className="flex items-center gap-4 ml-4 text-[#3f3f3f] font-bold">
              <div className="flex items-center gap-2">
                <label>Opacity:</label>
                <input 
                  type="range" 
                  min="0.1" 
                  max="1" 
                  step="0.1" 
                  value={opacity} 
                  onChange={(e) => setOpacity(parseFloat(e.target.value))}
                  className="w-24 accent-[#555]"
                />
              </div>
              <div className="flex items-center gap-1">
                <div className={`font-mono px-3 py-1 border-2 border-t-[#555] border-l-[#555] border-b-white border-r-white bg-[#8b8b8b] ${readingTime >= 3600 ? 'text-[#ff5555]' : 'text-white'}`}>
                  Time: {formatTime(readingTime)}
                </div>
                {!isBannedFromResearch && (
                  <button 
                    onClick={() => useGameStore.setState({ readingTime: 7200 })}
                    className="text-[10px] px-1 py-0.5 opacity-30 hover:opacity-100 bg-[#c6c6c6] text-[#aa0000] border border-[#555] hover:bg-[#d6d6d6] transition-opacity"
                    title="Demo 2h Ban"
                  >
                    +2h
                  </button>
                )}
              </div>
            </div>
          </div>
          <button 
            onClick={closeReader}
            className="p-1 hover:bg-[#8b8b8b] hover:text-white border-2 border-transparent hover:border-t-[#555] hover:border-l-[#555] hover:border-b-white hover:border-r-white text-[#3f3f3f]"
            title="Close (P)"
          >
            <X size={24} />
          </button>
        </div>
        
        {/* Main Content */}
        <div className="flex-1 p-4 flex gap-4 overflow-hidden bg-[#8b8b8b]">
          {isBannedFromResearch ? (
            <div className="w-full h-full flex items-center justify-center border-4 border-t-[#555] border-l-[#555] border-b-white border-r-white bg-[#c6c6c6]">
              <div className="text-center text-[#aa0000] max-w-lg p-8">
                <AlertTriangle className="mx-auto h-24 w-24 mb-6" />
                <h2 className="text-4xl font-black mb-4" style={{ textShadow: '2px 2px 0px #fff' }}>反内卷终极协议已触发</h2>
                <p className="text-xl mb-4 font-bold text-[#3f3f3f]">检测到你连续科研超过 2 小时！为了防止你猝死，本助手已将刚才的论文暂时封印。</p>
                <p className="text-2xl font-bold mt-8 mb-8">今天禁止再看任何论文！去打游戏！</p>
                
                <div className="flex flex-col items-center gap-4">
                  <button 
                    onClick={handleUseExtensionCard}
                    className="px-8 py-3 bg-[#c6c6c6] text-black font-bold text-xl border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white"
                  >
                    使用加时卡 (继续阅读 1h)
                  </button>
                  {extensionMessage && (
                    <p className="text-[#aa0000] font-bold bg-[#c6c6c6] p-2 border-2 border-t-[#555] border-l-[#555] border-b-white border-r-white">
                      {extensionMessage}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : pdfFile ? (
            <>
              {/* PDF Viewer */}
              <div className="flex-1 h-full border-4 border-t-[#555] border-l-[#555] border-b-white border-r-white bg-white overflow-hidden">
                <PdfViewer file={pdfFile} />
              </div>
              
              {/* AI Assistant Panel */}
              <div className="w-96 h-full flex flex-col border-4 border-t-white border-l-white border-b-[#555] border-r-[#555] bg-[#c6c6c6]">
                <div className="p-3 border-b-4 border-[#555] bg-[#c6c6c6] flex gap-2">
                  <button 
                    onClick={handleTLDR}
                    disabled={isProcessing || !extractedText}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-[#c6c6c6] text-black font-bold border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <FileText className="w-4 h-4" />
                    TLDR
                  </button>
                  <button 
                    onClick={handleBSReport}
                    disabled={isProcessing || !extractedText}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-[#c6c6c6] text-black font-bold border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <MessageSquare className="w-4 h-4" />
                    BS Report
                  </button>
                </div>
                <div className="flex-1 p-4 overflow-y-auto bg-black m-3 mb-0 border-4 border-t-[#555] border-l-[#555] border-b-white border-r-white text-white font-sans prose prose-invert prose-sm max-w-none">
                  {isProcessing && (
                    <div className="flex items-center justify-center py-8 text-[#aaa]">
                      <Loader2 className="w-8 h-8 animate-spin" />
                    </div>
                  )}
                  {!isProcessing && aiResponse && (
                    <ReactMarkdown>{aiResponse}</ReactMarkdown>
                  )}
                  {!isProcessing && !aiResponse && (
                    <div className="text-center text-[#aaa] py-8 font-bold">
                      Awaiting instructions...
                    </div>
                  )}
                </div>
                <div className="p-3 bg-[#c6c6c6] flex gap-2">
                  <input 
                    type="text" 
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAskQuestion()}
                    placeholder="向 AI 提问..."
                    disabled={isProcessing || !extractedText}
                    className="flex-1 px-3 py-2 bg-white text-black font-sans border-2 border-t-[#555] border-l-[#555] border-b-white border-r-white focus:outline-none disabled:opacity-50"
                  />
                  <button 
                    onClick={handleAskQuestion}
                    disabled={isProcessing || !extractedText || !question.trim()}
                    className="flex items-center justify-center px-4 bg-[#c6c6c6] text-black font-bold border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center border-4 border-t-[#555] border-l-[#555] border-b-white border-r-white bg-[#c6c6c6]">
              <div className="text-center text-[#3f3f3f]">
                <Coffee className="mx-auto h-16 w-16 mb-4" />
                <p className="text-2xl font-bold" style={{ textShadow: '1px 1px 0px #fff' }}>反内卷科研助手</p>
                <p className="text-lg font-bold mt-2">把 PDF 扔进来吧。AI 会帮你读，你负责挖矿就行。</p>
                <p className="text-sm mt-4 font-bold">别太拼命，我们会帮你提炼核心，省下时间去摸鱼。</p>
                <p className="text-sm mt-2 text-[#555] font-bold">Press 'P' in-game to quickly toggle this screen.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
