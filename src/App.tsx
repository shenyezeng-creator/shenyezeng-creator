/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef } from 'react';
import { Upload, Sparkles, FileSpreadsheet, X, Loader2, Copy } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { analyzeProduct, type ScenePrompt } from '@/services/ai';
import '@/types';

export default function App() {
  const [productImages, setProductImages] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sellingPoints, setSellingPoints] = useState<string | null>(null);
  const [prompts, setPrompts] = useState<ScenePrompt[]>([]);
  const [activeTab, setActiveTab] = useState<'upload' | 'results'>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newImages: string[] = [];
      let processedCount = 0;

      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            newImages.push(event.target.result as string);
          }
          processedCount++;
          if (processedCount === files.length) {
            setProductImages(prev => [...prev, ...newImages]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index: number) => {
    setProductImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleAnalyze = async () => {
    if (productImages.length === 0) return;
    
    setIsAnalyzing(true);
    setSellingPoints(null);
    setPrompts([]);
    
    try {
      const result = await analyzeProduct(productImages, description);
      setSellingPoints(result.sellingPoints);
      setPrompts(result.prompts);
      setActiveTab('results');
    } catch (error: any) {
      console.error("Analysis failed", error);
      alert("产品分析失败，请重试。");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExportExcel = () => {
    const data = prompts.map((p, index) => ({
      '序号': index + 1,
      '场景标题': p.title,
      '详细总结提示词': p.summary,
      '一、整体风格': p.structuredPrompt?.style || '',
      '二、产品特征': p.structuredPrompt?.productFeatures || '',
      '三、构图与镜头景别': p.structuredPrompt?.composition || '',
      '四、设计元素与氛围营造': p.structuredPrompt?.designElements || '',
      '完整提示词': p.prompt
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "场景提示词");
    XLSX.writeFile(wb, "产品场景提示词.xlsx");
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Could add toast notification here
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-indigo-600" />
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
              产品场景生成器
            </h1>
          </div>
          <div className="text-sm text-gray-500 hidden sm:block">
            Powered by Gemini 3.1
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {activeTab === 'upload' ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-3xl mx-auto space-y-8"
            >
              <div className="text-center space-y-4">
                <h2 className="text-3xl font-bold tracking-tight text-gray-900">
                  一键生成产品营销场景
                </h2>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  上传白底产品图，AI自动提炼卖点并生成30种不同风格的营销场景提示词。
                </p>
              </div>

              <Card className="border-2 border-dashed border-gray-200 hover:border-indigo-400 transition-colors">
                <CardContent className="p-8">
                  <div className="flex flex-col items-center justify-center space-y-4">
                    {productImages.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 w-full">
                        {productImages.map((img, index) => (
                          <div key={index} className="relative group aspect-square bg-gray-100 rounded-lg overflow-hidden border">
                            <img 
                              src={img} 
                              alt={`Product angle ${index + 1}`} 
                              className="w-full h-full object-contain p-2"
                            />
                            <button 
                              onClick={() => removeImage(index)}
                              className="absolute top-1 right-1 p-1.5 bg-white/80 backdrop-blur-sm rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 hover:text-red-600"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                        <div 
                          onClick={() => fileInputRef.current?.click()}
                          className="aspect-square flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 transition-colors"
                        >
                          <Upload className="w-6 h-6 text-gray-400 mb-2" />
                          <span className="text-xs text-gray-500">添加更多</span>
                        </div>
                      </div>
                    ) : (
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full h-64 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 rounded-lg transition-colors"
                      >
                        <div className="p-4 bg-indigo-50 rounded-full mb-4">
                          <Upload className="w-8 h-8 text-indigo-600" />
                        </div>
                        <p className="text-lg font-medium text-gray-900">点击上传产品图片</p>
                        <p className="text-sm text-gray-500 mt-1">支持多张图片上传 (PNG/JPG)</p>
                      </div>
                    )}
                    <input 
                      ref={fileInputRef}
                      type="file" 
                      accept="image/*" 
                      multiple
                      className="hidden" 
                      onChange={handleImageUpload}
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <label className="block text-sm font-medium text-gray-700">
                  产品描述与卖点
                </label>
                <Textarea
                  placeholder="例如：一款轻便的跑步鞋，透气网面，高回弹泡沫鞋底，适合马拉松跑者。红色和黑色可选。"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="min-h-[120px] text-base"
                />
              </div>

              <Button 
                size="lg" 
                className="w-full text-lg h-12 bg-indigo-600 hover:bg-indigo-700"
                disabled={productImages.length === 0 || isAnalyzing}
                onClick={handleAnalyze}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    正在分析产品并生成提示词...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    生成提示词
                  </>
                )}
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <Button variant="outline" onClick={() => setActiveTab('upload')}>
                  ← 返回上传
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleExportExcel}>
                    <FileSpreadsheet className="w-4 h-4 mr-2" />
                    导出 Excel
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Product Info */}
                <div className="lg:col-span-1 space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>产品卖点分析</CardTitle>
                      <CardDescription>AI 提炼的营销卖点</CardDescription>
                    </CardHeader>
                    <CardContent className="prose prose-sm max-w-none text-gray-600">
                      <ReactMarkdown>{sellingPoints || ''}</ReactMarkdown>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle>原始图片</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-2">
                        {productImages.map((img, idx) => (
                          <div key={idx} className="bg-gray-100 rounded-lg p-2 aspect-square">
                            <img src={img} alt={`Original ${idx + 1}`} className="w-full h-full object-contain" />
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column: Generated Scenes */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-gray-900">
                      场景提示词 ({prompts.length})
                    </h2>
                  </div>

                  {/* Prompt Table View */}
                  <Card className="overflow-hidden">
                    <CardHeader>
                      <CardTitle>提示词结构化列表</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-700 font-medium">
                          <tr>
                            <th className="px-4 py-3 whitespace-nowrap w-24">场景标题</th>
                            <th className="px-4 py-3 whitespace-nowrap w-48">详细总结提示词</th>
                            <th className="px-4 py-3 whitespace-nowrap">一、整体风格</th>
                            <th className="px-4 py-3 whitespace-nowrap">二、产品特征</th>
                            <th className="px-4 py-3 whitespace-nowrap">三、构图与镜头</th>
                            <th className="px-4 py-3 whitespace-nowrap">四、设计元素</th>
                            <th className="px-4 py-3 whitespace-nowrap w-16">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {prompts.map((p) => (
                            <tr key={p.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 font-medium align-top">{p.title}</td>
                              <td className="px-4 py-3 text-gray-600 align-top min-w-[200px]">{p.summary}</td>
                              <td className="px-4 py-3 text-gray-600 align-top">{p.structuredPrompt?.style}</td>
                              <td className="px-4 py-3 text-gray-600 align-top">{p.structuredPrompt?.productFeatures}</td>
                              <td className="px-4 py-3 text-gray-600 align-top">{p.structuredPrompt?.composition}</td>
                              <td className="px-4 py-3 text-gray-600 align-top">{p.structuredPrompt?.designElements}</td>
                              <td className="px-4 py-3 align-top">
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-8 w-8"
                                  onClick={() => copyToClipboard(p.prompt)}
                                  title="复制完整提示词"
                                >
                                  <Copy className="w-4 h-4" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

