"use client";

import React, { useState, useRef } from 'react';
import { 
  Lock, 
  Search, 
  FileText, 
  Layers, 
  Image as ImageIcon, 
  Droplet, 
  Images, 
  Minimize,
  UploadCloud,
  X,
  ArrowLeft,
  GripVertical,
  Loader2
} from 'lucide-react';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [password, setPassword] = useState('');
  const [currentView, setCurrentView] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // 各个工具的专属状态
  const [extractPages, setExtractPages] = useState('');
  const [extractMode, setExtractMode] = useState('single'); 
  
  const [watermarkType, setWatermarkType] = useState('text');
  const [watermarkText, setWatermarkText] = useState('');
  const [watermarkImage, setWatermarkImage] = useState(null);
  const [skipFirstPage, setSkipFirstPage] = useState(true);

  const [pdf2imgQuality, setPdf2imgQuality] = useState('standard');
  const [pdf2imgFormat, setPdf2imgFormat] = useState('jpg');

  // --- 新增：PDF 压缩专属状态 ---
  const [compressLevel, setCompressLevel] = useState('recommended');
  // ---------------------------

  const dragItem = useRef();
  const dragOverItem = useRef();

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === '123456') {
      setIsLoggedIn(true);
    } else {
      alert('密码错误，请重试！(演示密码为 123456)');
    }
  };

  const tools = [
    { id: 'extract', name: '提取指定页面', icon: <FileText size={32} />, desc: '精准提取多页PDF中的特定页面，可打包或分开输出。' },
    { id: 'merge', name: '合并多个 PDF', icon: <Layers size={32} />, desc: '将多个PDF文件按你的顺序合并为一个完整文件。' },
    { id: 'img2pdf', name: '图片转 PDF', icon: <ImageIcon size={32} />, desc: '将多张图片无损打包成PDF，支持手动拖拽排序。' },
    { id: 'watermark', name: 'PDF 加水印', icon: <Droplet size={32} />, desc: '支持文字/图片水印，支持除封面外全局添加。' },
    { id: 'pdf2img', name: 'PDF 转图片', icon: <Images size={32} />, desc: '按原画质拆分PDF为多张图片，文件名规范排序。' },
    { id: 'compress', name: 'PDF 压缩', icon: <Minimize size={32} />, desc: '智能压缩庞大体积文件，提供低/中/高压缩级别选择。' },
  ];

  const filteredTools = tools.filter(tool => 
    tool.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    tool.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
      rawFile: file 
    }));
    setUploadedFiles(prev => [...prev, ...files]);
  };

  const handleFileInput = (e) => {
    const files = Array.from(e.target.files).map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
      rawFile: file 
    }));
    setUploadedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (id) => {
    setUploadedFiles(uploadedFiles.filter(f => f.id !== id));
  };

  const handleSortDragStart = (e, index) => {
    dragItem.current = index;
    e.target.style.opacity = '0.5';
  };

  const handleSortDragEnter = (e, index) => {
    dragOverItem.current = index;
  };

  const handleSortDragEnd = (e) => {
    e.target.style.opacity = '1';
    if (dragItem.current !== undefined && dragOverItem.current !== undefined && dragItem.current !== dragOverItem.current) {
      const newList = [...uploadedFiles];
      const draggedItemContent = newList[dragItem.current];
      newList.splice(dragItem.current, 1);
      newList.splice(dragOverItem.current, 0, draggedItemContent);
      setUploadedFiles(newList);
    }
    dragItem.current = null;
    dragOverItem.current = null;
  };

  const handleProcess = async () => {
    const allowedTools = ['merge', 'extract', 'img2pdf', 'watermark', 'pdf2img', 'compress'];
    if (!allowedTools.includes(currentView)) {
      alert("该功能正在开发中！");
      return;
    }

    if (uploadedFiles.length === 0) {
      alert(`请先上传 ${currentView === 'img2pdf' ? '图片' : 'PDF'} 文件哦！`);
      return;
    }

    setIsProcessing(true); 
    try {
      const formData = new FormData();
      let apiUrl = "";
      let defaultDownloadName = "处理完成.pdf";

      if (currentView === 'merge') {
        if (uploadedFiles.length < 2) {
          alert("合并功能至少需要上传 2 个 PDF 文件哦！");
          setIsProcessing(false);
          return;
        }
        uploadedFiles.forEach(item => {
          formData.append("files", item.rawFile);
        });
        apiUrl = "http://localhost:8000/api/merge";
        defaultDownloadName = "合并完成_超级工具箱.pdf";
        
      } else if (currentView === 'extract') {
        if (!extractPages.trim()) {
          alert("请输入需要提取的页码！");
          setIsProcessing(false);
          return;
        }
        formData.append("file", uploadedFiles[0].rawFile);
        formData.append("pages", extractPages);
        formData.append("mode", extractMode);
        apiUrl = "http://localhost:8000/api/extract";

      } else if (currentView === 'img2pdf') {
        uploadedFiles.forEach(item => {
          formData.append("files", item.rawFile);
        });
        apiUrl = "http://localhost:8000/api/img2pdf";
        defaultDownloadName = "原画图片合集.pdf";

      } else if (currentView === 'watermark') {
        formData.append("file", uploadedFiles[0].rawFile);
        formData.append("type", watermarkType);
        formData.append("skipFirst", skipFirstPage);

        if (watermarkType === 'text') {
          if (!watermarkText.trim()) {
            alert("请输入需要添加的水印文字！");
            setIsProcessing(false);
            return;
          }
          formData.append("text", watermarkText);
        } else {
          if (!watermarkImage) {
            alert("请点击上方按钮选择一张图片作为水印！");
            setIsProcessing(false);
            return;
          }
          formData.append("watermarkImage", watermarkImage);
        }
        apiUrl = "http://localhost:8000/api/watermark";
        defaultDownloadName = "加水印后的文件.pdf";
        
      } else if (currentView === 'pdf2img') {
        formData.append("file", uploadedFiles[0].rawFile);
        formData.append("quality", pdf2imgQuality);
        formData.append("format", pdf2imgFormat);
        apiUrl = "http://localhost:8000/api/pdf2img";

      } else if (currentView === 'compress') {
        formData.append("file", uploadedFiles[0].rawFile);
        formData.append("level", compressLevel);
        apiUrl = "http://localhost:8000/api/compress";
        defaultDownloadName = "瘦身成功_压缩版.pdf";
      }

      const response = await fetch(apiUrl, {
        method: "POST",
        body: formData,
      });

      const contentType = response.headers.get("Content-Type");
      if (contentType && contentType.includes("application/json")) {
        const errorData = await response.json();
        throw new Error(errorData.error || "后端返回了未知的错误");
      }

      if (!response.ok) {
        throw new Error("后端服务异常，状态码: " + response.status);
      }

      const isZip = contentType && contentType.includes("zip");
      let finalDownloadName = isZip ? "打包文件.zip" : defaultDownloadName;
      let finalBlob = await response.blob();

      // --- 核心升级：智能防膨胀拦截系统 ---
      if (currentView === 'compress' && !isZip) {
        const originalFile = uploadedFiles[0].rawFile;
        const originalSize = originalFile.size;
        
        // 如果后端传回来的压缩文件，比原来的文件还要大，或者一样大
        if (finalBlob.size >= originalSize) {
          alert(`😎 您的原文件已经非常完美啦！\n\n原文件大小：${(originalSize / 1024).toFixed(2)} KB\n系统处理后：${(finalBlob.size / 1024).toFixed(2)} KB\n\n由于原文件已经处于最优状态，没有冗余底层代码可供清理。为了防止文件变大，系统拦截了该操作，并将直接为您原封不动地下载原文件！`);
          // 偷梁换柱：丢弃变大的文件，把原文件还给用户
          finalBlob = originalFile; 
          finalDownloadName = "最优原文件_无需压缩.pdf";
        }
      }
      // ------------------------------------

      const url = window.URL.createObjectURL(finalBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = finalDownloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error(error);
      alert("出错了！\n" + error.message);
    } finally {
      setIsProcessing(false); 
    }
  };

  const renderToolOptions = () => {
    switch (currentView) {
      case 'extract':
        return (
          <div className="mb-8 p-6 bg-blue-50/50 rounded-xl border border-blue-100">
            <h4 className="font-semibold text-blue-800 mb-4 flex items-center"><FileText size={18} className="mr-2"/> 提取页面设置</h4>
            <input 
              type="text" 
              placeholder="请输入需要提取的页码，如: 1, 56, 89-99" 
              value={extractPages}
              onChange={(e) => setExtractPages(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4 transition-shadow bg-white" 
            />
            <div className="flex flex-col sm:flex-row sm:items-center gap-6 text-sm text-gray-700">
              <label className="flex items-center gap-2 cursor-pointer hover:text-blue-600">
                <input 
                  type="radio" 
                  name="extractMode" 
                  checked={extractMode === 'single'}
                  onChange={() => setExtractMode('single')}
                  className="w-4 h-4 text-blue-600" 
                /> 
                打包输出为一个 PDF
              </label>
              <label className="flex items-center gap-2 cursor-pointer hover:text-blue-600">
                <input 
                  type="radio" 
                  name="extractMode" 
                  checked={extractMode === 'multiple'}
                  onChange={() => setExtractMode('multiple')}
                  className="w-4 h-4 text-blue-600" 
                /> 
                分别输出为多个 PDF (ZIP下载)
              </label>
            </div>
          </div>
        );
      case 'compress':
         return (
          <div className="mb-8 p-6 bg-blue-50/50 rounded-xl border border-blue-100">
            <h4 className="font-semibold text-blue-800 mb-4 flex items-center"><Minimize size={18} className="mr-2"/> 选择压缩级别</h4>
            <select 
              value={compressLevel}
              onChange={(e) => setCompressLevel(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white cursor-pointer transition-shadow"
            >
              <option value="recommended">推荐压缩 (清理多余底层代码，完美保持画质)</option>
              <option value="low">轻度压缩 (仅移除未使用的引用)</option>
              <option value="high">深度压缩 (深度清理流数据，适合图文混排)</option>
            </select>
          </div>
        );
      case 'watermark':
        return (
          <div className="mb-8 p-6 bg-blue-50/50 rounded-xl border border-blue-100">
            <h4 className="font-semibold text-blue-800 mb-4 flex items-center"><Droplet size={18} className="mr-2"/> 水印参数设置</h4>
            
            <div className="flex gap-6 mb-4 text-sm text-gray-800 font-medium">
              <label className="flex items-center gap-2 cursor-pointer hover:text-blue-600">
                <input 
                  type="radio" 
                  checked={watermarkType === 'text'} 
                  onChange={() => setWatermarkType('text')} 
                  className="w-4 h-4 text-blue-600" 
                /> 
                文字水印
              </label>
              <label className="flex items-center gap-2 cursor-pointer hover:text-blue-600">
                <input 
                  type="radio" 
                  checked={watermarkType === 'image'} 
                  onChange={() => setWatermarkType('image')} 
                  className="w-4 h-4 text-blue-600" 
                /> 
                图片水印
              </label>
            </div>

            {watermarkType === 'text' ? (
              <input 
                type="text" 
                placeholder="请输入文字水印内容 (如: 内部绝密资料)" 
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4 transition-shadow bg-white" 
              />
            ) : (
              <div className="mb-4 bg-white p-4 rounded-lg border border-gray-200 flex flex-col sm:flex-row items-center gap-4">
                <label className="bg-blue-50 hover:bg-blue-100 text-blue-600 px-4 py-2 rounded-lg cursor-pointer transition-colors font-medium border border-blue-200">
                  选择水印图片
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={(e) => setWatermarkImage(e.target.files[0])}
                    className="hidden"
                  />
                </label>
                <span className="text-sm text-gray-500 truncate">
                  {watermarkImage ? `已选择: ${watermarkImage.name}` : '未选择图片 (推荐透明背景PNG)'}
                </span>
              </div>
            )}

            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer hover:text-blue-600">
              <input 
                type="checkbox" 
                checked={skipFirstPage}
                onChange={(e) => setSkipFirstPage(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600" 
              /> 
              除首页(封面)不添加外，其它页面全添加
            </label>
          </div>
        );
      case 'pdf2img':
        return (
          <div className="mb-8 p-6 bg-blue-50/50 rounded-xl border border-blue-100">
            <h4 className="font-semibold text-blue-800 mb-4 flex items-center"><Images size={18} className="mr-2"/> 渲染输出设置</h4>
            <div className="flex flex-col sm:flex-row gap-4">
              <select 
                value={pdf2imgQuality}
                onChange={(e) => setPdf2imgQuality(e.target.value)}
                className="flex-1 px-4 py-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white cursor-pointer transition-shadow"
              >
                <option value="original">原画级 (极清无损，文件最大)</option>
                <option value="super">超清画质</option>
                <option value="high">高清画质</option>
                <option value="standard">标准画质 (推荐)</option>
              </select>
              <select 
                value={pdf2imgFormat}
                onChange={(e) => setPdf2imgFormat(e.target.value)}
                className="flex-1 px-4 py-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white cursor-pointer transition-shadow"
              >
                <option value="jpg">JPG 格式 (兼容性最好)</option>
                <option value="png">PNG 格式 (无损图)</option>
                <option value="webp">WEBP 格式 (体积最小)</option>
              </select>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md text-center">
          <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
            <Lock className="text-blue-600" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">专属 PDF 工具箱</h1>
          <p className="text-gray-500 mb-8">此工具仅对特定人员开放，请验证身份</p>
          <form onSubmit={handleLogin}>
            <input 
              type="password" 
              placeholder="请输入访问密码 (演示: 123456)" 
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4 transition-all"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button 
              type="submit" 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              进入工具箱
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (currentView !== 'home') {
    const currentTool = tools.find(t => t.id === currentView);
    return (
      <div className="min-h-screen bg-gray-50 p-6 md:p-12">
        <div className="max-w-4xl mx-auto">
          <button 
            onClick={() => {setCurrentView('home'); setUploadedFiles([]);}}
            className="flex items-center text-gray-600 hover:text-blue-600 mb-8 transition-colors"
          >
            <ArrowLeft className="mr-2" size={20} /> 返回首页
          </button>

          <div className="bg-white rounded-2xl shadow-sm p-8 mb-6 flex items-center gap-4">
            <div className="p-4 bg-blue-50 text-blue-600 rounded-xl">
              {currentTool.icon}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800">{currentTool.name}</h2>
              <p className="text-gray-500 mt-1">{currentTool.desc}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-8">
            {renderToolOptions()}

            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'}`}
            >
              <UploadCloud className={`mx-auto mb-4 ${isDragging ? 'text-blue-500' : 'text-gray-400'}`} size={48} />
              <h3 className="text-lg font-medium text-gray-800 mb-2">拖拽 {currentView === 'img2pdf' ? '图片' : 'PDF'} 文件到此处</h3>
              <p className="text-gray-500 mb-6">或者</p>
              <label className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg cursor-pointer transition-colors font-medium">
                选择本地文件
                <input 
                  type="file" 
                  multiple 
                  accept={currentView === 'img2pdf' ? "image/*" : ".pdf"} 
                  className="hidden" 
                  onChange={handleFileInput} 
                />
              </label>
            </div>

            {uploadedFiles.length > 0 && (
              <div className="mt-8">
                <h4 className="text-lg font-semibold text-gray-800 mb-4">待处理文件</h4>
                <div className="space-y-3">
                  {uploadedFiles.map((file, index) => (
                    <div 
                      key={file.id} 
                      draggable
                      onDragStart={(e) => handleSortDragStart(e, index)}
                      onDragEnter={(e) => handleSortDragEnter(e, index)}
                      onDragEnd={handleSortDragEnd}
                      onDragOver={(e) => e.preventDefault()}
                      className="flex items-center justify-between bg-white p-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-all cursor-move hover:border-blue-400 active:scale-[0.99] active:shadow-inner"
                    >
                      <div className="flex items-center gap-4 pointer-events-none">
                        <GripVertical className="text-gray-400" size={20} />
                        <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">
                          {index + 1}
                        </span>
                        <div>
                          <p className="text-gray-800 font-medium truncate max-w-[200px] md:max-w-md">{file.name}</p>
                          <p className="text-xs text-gray-500">{file.size}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => removeFile(file.id)} 
                        className="text-gray-400 hover:text-red-500 p-2 transition-colors cursor-pointer z-10"
                      >
                        <X size={20} />
                      </button>
                    </div>
                  ))}
                </div>
                
                <button 
                  onClick={handleProcess}
                  disabled={isProcessing}
                  className={`w-full mt-6 text-white font-bold py-4 rounded-xl shadow-lg transition-all text-lg flex items-center justify-center
                    ${isProcessing ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'}`}
                >
                  {isProcessing ? (
                    <><Loader2 className="animate-spin mr-2" size={24} /> 正在拼命处理中...</>
                  ) : (
                    '开始处理并下载'
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 text-white p-2 rounded-lg">
              <Layers size={24} />
            </div>
            <h1 className="text-xl font-bold text-gray-800">超级 PDF 工具箱</h1>
          </div>
          
          <div className="relative w-full md:w-96">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="text-gray-400" size={20} />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-full leading-5 bg-gray-50 placeholder-gray-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
              placeholder="搜索需要的工具..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <button 
            onClick={() => setIsLoggedIn(false)}
            className="text-sm text-gray-500 hover:text-red-500 transition-colors"
          >
            退出登录
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 mt-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-8">所有工具</h2>
        
        {filteredTools.length === 0 ? (
          <div className="text-center py-20 text-gray-500">
            没有找到相关的工具，请换个关键词试试。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTools.map((tool) => (
              <div 
                key={tool.id}
                onClick={() => setCurrentView(tool.id)}
                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-xl hover:border-blue-100 cursor-pointer transition-all duration-300 transform hover:-translate-y-1 group"
              >
                <div className="w-14 h-14 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6 group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
                  {tool.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">{tool.name}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{tool.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}