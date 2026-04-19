import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

interface PdfViewerProps {
  file: File;
  presentationMode?: boolean;
  onTogglePresentation?: () => void;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({ file, presentationMode, onTogglePresentation }) => {
  const [pdf, setPdf] = useState<any>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isRendering, setIsRendering] = useState(false);

  useEffect(() => {
    const loadPdf = async () => {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const loadedPdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        setPdf(loadedPdf);
        setNumPages(loadedPdf.numPages);
        setCurrentPage(1);
      } catch (error) {
        console.error("Error loading PDF:", error);
      }
    };
    loadPdf();
  }, [file]);

  useEffect(() => {
    let renderTask: any = null;

    const renderPage = async () => {
      if (!pdf || !canvasRef.current) return;
      setIsRendering(true);
      try {
        const page = await pdf.getPage(currentPage);
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Calculate scale to fit width
        const containerWidth = canvas.parentElement?.clientWidth || 800;
        const unscaledViewport = page.getViewport({ scale: 1.0 });
        const scale = (containerWidth - 40) / unscaledViewport.width; // 40px padding
        const viewport = page.getViewport({ scale: Math.max(scale, 1.0) });

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        renderTask = page.render({
          canvasContext: ctx,
          viewport: viewport,
        });

        await renderTask.promise;
      } catch (error: any) {
        if (error?.name === 'RenderingCancelledException') {
          // Ignore cancelled renders
        } else {
          console.error("Error rendering page:", error);
        }
      } finally {
        setIsRendering(false);
      }
    };

    renderPage();

    return () => {
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdf, currentPage]);

  return (
    <div className="flex flex-col h-full w-full bg-[#8b8b8b]">
      <div className="flex justify-between items-center p-2 bg-[#c6c6c6] border-b-4 border-[#555]">
        <button 
          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          disabled={currentPage <= 1 || isRendering}
          className="px-4 py-1 bg-[#c6c6c6] text-black font-bold border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white disabled:opacity-50"
        >
          上一页 (Prev)
        </button>
        <div className="flex items-center gap-4">
          <span className="font-bold text-[#3f3f3f]">
            {currentPage} / {numPages || '-'}
          </span>
          {onTogglePresentation && (
            <button 
              onClick={onTogglePresentation}
              className={`px-4 py-1 font-bold border-2 ${presentationMode ? 'bg-[#8b8b8b] text-white border-t-[#555] border-l-[#555] border-b-white border-r-white' : 'bg-[#c6c6c6] text-black border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white'}`}
            >
              {presentationMode ? '退出展示 (Exit)' : '小组展示 (Present)'}
            </button>
          )}
        </div>
        <button 
          onClick={() => setCurrentPage(p => Math.min(numPages, p + 1))}
          disabled={currentPage >= numPages || isRendering}
          className="px-4 py-1 bg-[#c6c6c6] text-black font-bold border-2 border-t-white border-l-white border-b-[#555] border-r-[#555] hover:bg-[#d6d6d6] active:border-t-[#555] active:border-l-[#555] active:border-b-white active:border-r-white disabled:opacity-50"
        >
          下一页 (Next)
        </button>
      </div>
      <div className="flex-1 overflow-auto p-4 flex justify-center bg-[#3f3f3f]">
        <canvas ref={canvasRef} className="bg-white shadow-lg max-w-full" />
      </div>
    </div>
  );
};
