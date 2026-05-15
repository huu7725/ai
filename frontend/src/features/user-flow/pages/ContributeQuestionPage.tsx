import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";
import { FlowShell } from "../components/FlowShell";
import { extractQuestionsFromImage, saveQuestionsFromAI, type AIQuestion } from "@/services/aiService";
import { useSubjectsStore } from "@/lib/store/subjects.store";
import { apiService } from "@/services/apiService";

type EditableQuestion = AIQuestion & { _edited?: boolean };

export function ContributeQuestionPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [subjectId, setSubjectId] = useState<string>("");
  const [numQuestions, setNumQuestions] = useState<number>(5);
  const [questions, setQuestions] = useState<EditableQuestion[]>([]);
  const [rawText, setRawText] = useState<string>("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [extractingError, setExtractingError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { subjects, setListSubject } = useSubjectsStore();

  useEffect(() => {
    if (subjects.length === 0) {
      apiService.fetchAllSubject().then(setListSubject).catch(console.error);
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setQuestions([]);
    setRawText("");
    setExtractingError(null);
    setSaveMessage(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setQuestions([]);
      setRawText("");
      setExtractingError(null);
      setSaveMessage(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleExtract = async () => {
    if (!selectedFile || !subjectId) return;
    setIsExtracting(true);
    setExtractingError(null);
    setSaveMessage(null);
    try {
      const result = await extractQuestionsFromImage(selectedFile, subjectId, "", numQuestions);
      setQuestions(result.questions.map(q => ({ ...q, _edited: false })));
      setRawText(result.raw_text || "");
    } catch (err) {
      setExtractingError(err instanceof Error ? err.message : "Loi khi trich xuat cau hoi");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleQuestionChange = (index: number, field: keyof AIQuestion, value: string | number) => {
    setQuestions(prev => prev.map((q, i) =>
      i === index ? { ...q, [field]: value, _edited: true } : q
    ));
  };

  const handleAnswerChange = (qIndex: number, aIndex: number, value: string) => {
    setQuestions(prev => prev.map((q, qi) => {
      if (qi !== qIndex) return q;
      const newAnswers = q.answers.map((a, ai) =>
        ai === aIndex ? { ...a, description: value } : a
      );
      return { ...q, answers: newAnswers, _edited: true };
    }));
  };

  const handleSetCorrect = (qIndex: number, aIndex: number) => {
    setQuestions(prev => prev.map((q, qi) => {
      if (qi !== qIndex) return q;
      const newAnswers = q.answers.map((a, ai) => ({
        ...a,
        valid: ai === aIndex,
      }));
      return { ...q, answers: newAnswers, _edited: true };
    }));
  };

  const handleSaveAll = async () => {
    if (!subjectId || questions.length === 0) return;
    setIsSaving(true);
    setSaveMessage(null);
    try {
      await saveQuestionsFromAI({ questions, subjectId });
      setSaveMessage({ type: "success", text: `Da luu thanh cong ${questions.length} cau hoi!` });
      setQuestions([]);
      setRawText("");
      setSelectedFile(null);
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setSaveMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Loi khi luu cau hoi",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setQuestions([]);
    setRawText("");
    setSelectedFile(null);
    setPreviewUrl(null);
    setExtractingError(null);
    setSaveMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <FlowShell
      description="Tai hinh anh len de AI tao danh sach cau hoi trac nghiem. Ban co the xem truoc, chinh sua truoc khi luu."
      title="Dong gop cau hoi"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <Card>
            <CardContent className="p-5">
              <h2 className="mb-4 text-base font-semibold text-neutral-800">Tai hinh anh</h2>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              {!previewUrl ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 p-10 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/30"
                >
                  <svg className="mb-3 size-10 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-sm font-medium text-neutral-600">Keo tha hinh anh vao day</p>
                  <p className="mt-1 text-xs text-neutral-400">hoac nhan de chon file</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-xl border border-neutral-200">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="max-h-72 w-full object-contain"
                    />
                    <button
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewUrl(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                    >
                      <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-neutral-500">Mon hoc</label>
                      <select
                        value={subjectId}
                        onChange={e => setSubjectId(e.target.value)}
                        className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                      >
                        <option value="">Chon mon hoc</option>
                        {subjects.map(s => (
                          <option key={s.id} value={s.id}>{s.name || s.subjectName}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-neutral-500">So cau hoi</label>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        value={numQuestions}
                        onChange={e => setNumQuestions(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <Button
                    onClick={handleExtract}
                    disabled={!subjectId || isExtracting}
                    variant="accent"
                    className="w-full"
                  >
                    {isExtracting ? (
                      <>
                        <svg className="animate-spin size-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Dang trich xuat...
                      </>
                    ) : "Trich xuat cau hoi"}
                  </Button>
                </div>
              )}

              {extractingError && (
                <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  {extractingError}
                </div>
              )}
            </CardContent>
          </Card>

          {rawText && (
            <Card>
              <CardContent className="p-5">
                <h3 className="mb-2 text-sm font-semibold text-neutral-700">Noi dung trich xuat tu anh</h3>
                <p className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg border border-neutral-100 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600">
                  {rawText}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {questions.length > 0 ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-neutral-800">
                  {questions.length} cau hoi duoc tao
                </h2>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={handleReset}>
                    Huy
                  </Button>
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={handleSaveAll}
                    disabled={isSaving}
                  >
                    {isSaving ? "Dang luu..." : `Luu ${questions.length} cau hoi`}
                  </Button>
                </div>
              </div>

              {saveMessage && (
                <div className={`rounded-lg border p-3 text-sm ${
                  saveMessage.type === "success"
                    ? "border-green-200 bg-green-50 text-green-700"
                    : "border-red-200 bg-red-50 text-red-600"
                }`}>
                  {saveMessage.text}
                </div>
              )}

              <div className="space-y-4">
                {questions.map((q, qi) => (
                  <Card key={qi}>
                    <CardContent className="p-4">
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-600">
                          {qi + 1}
                        </span>
                        <div className="flex-1 space-y-1">
                          <textarea
                            value={q.question}
                            onChange={e => handleQuestionChange(qi, "question", e.target.value)}
                            rows={2}
                            className="w-full resize-none rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                          />
                        </div>
                        <select
                          value={q.difficulty}
                          onChange={e => handleQuestionChange(qi, "difficulty", Number(e.target.value))}
                          className="shrink-0 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs outline-none"
                        >
                          <option value={1}>De</option>
                          <option value={2}>Trung binh</option>
                          <option value={3}>Kho</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        {q.answers.map((a, ai) => (
                          <div key={ai} className="flex items-center gap-2">
                            <button
                              onClick={() => handleSetCorrect(qi, ai)}
                              className={`shrink-0 size-5 rounded-full border-2 text-xs font-bold transition-colors ${
                                a.valid
                                  ? "border-green-500 bg-green-500 text-white"
                                  : "border-neutral-300 text-transparent hover:border-neutral-400"
                              }`}
                            >
                              {String.fromCharCode(65 + ai)}
                            </button>
                            <input
                              value={a.description}
                              onChange={e => handleAnswerChange(qi, ai, e.target.value)}
                              className="flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-indigo-400"
                            />
                          </div>
                        ))}
                      </div>

                      {q.explanation && (
                        <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-2">
                          <p className="text-xs text-blue-600">
                            <span className="font-medium">Giai thich:</span> {q.explanation}
                          </p>
                        </div>
                      )}

                      {q._edited && (
                        <p className="mt-2 text-xs italic text-amber-500">Da chinh sua</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-16 text-center">
                <svg className="mb-4 size-12 text-neutral-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm font-medium text-neutral-400">Chua co cau hoi nao</p>
                <p className="mt-1 text-xs text-neutral-400">Tai hinh anh ben trai va nhan Trich xuat cau hoi</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </FlowShell>
  );
}
