
import {
    FileText,
    File,
    FileSpreadsheet,
    FileCode,
  } from "lucide-react";
  
  const documents = [
    {
      label: "PDF",
      icon: FileText,
      position: "left-[8%] top-[12%]",
      rotation: "-rotate-12",
      size: "h-16 w-16",
    },
    {
      label: "DOCX",
      icon: FileText,
      position: "left-[27%] top-[65%]",
      rotation: "rotate-12",
      size: "h-12 w-12",
    },
    {
      label: "TXT",
      icon: File,
      position: "right-[12%] top-[15%]",
      rotation: "rotate-12",
      size: "h-14 w-14",
    },
    {
      label: "XLSX",
      icon: FileSpreadsheet,
      position: "right-[30%] top-[70%]",
      rotation: "-rotate-12",
      size: "h-16 w-16",
    },
    {
      label: "DOC",
      icon: FileCode,
      position: "left-[48%] top-[5%]",
      rotation: "rotate-6",
      size: "h-10 w-10",
    },
    {
      label: "PDF",
      icon: FileText,
      position: "right-[5%] top-[65%]",
      rotation: "-rotate-6",
      size: "h-11 w-11",
    },
  ];
  
  export default function DocumentDecorations() {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {documents.map((doc, index) => {
          const Icon = doc.icon;
  
          return (
            <div
              key={index}
              className={`
                absolute ${doc.position}
                ${doc.rotation}
                ${doc.size}
                flex flex-col items-center justify-center
                rounded-xl border border-violet-400/20
                bg-violet-500/[0.07]
                text-violet-300/40
                shadow-lg shadow-violet-950/10
                backdrop-blur-sm
                transition-transform duration-700
              `}
            >
              <Icon size={24} strokeWidth={1.4} />
  
              <span className="mt-1 text-[8px] font-semibold tracking-wider">
                {doc.label}
              </span>
            </div>
          );
        })}
      </div>
    );
  }
  