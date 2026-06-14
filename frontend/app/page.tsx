'use client'
import { useCallback, useMemo, useState } from "react";
import { BASE_URL, getSuffixByFolder } from "@/services/path";
import { FaArrowRight } from "react-icons/fa";

export default function VCFPages() {
  const [folderPath, setFolderPath] = useState<string>('')
  const [extensions, setExtensions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [cleanLoading, setCleanLoading] = useState(false)
  const [cleaningList, setCleaningList] = useState<string[]>([])
  const [cleaningPercent, setCleaningPercent] = useState(0)
  const [cleaningCount, setCleaningCount] = useState('')
  const [fileStructure, setFileStructure] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null);

  const handleCleaning = async () => {
    setCleanLoading(true)
    setCleaningList([])
    setCleaningPercent(0)
    setCleaningCount('0/0')

    const response = await fetch(`${BASE_URL}/cleaning?path=${encodeURIComponent(folderPath)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ "files": fileStructure })
    })
    if (!response.ok) {
      const errorData = await response.json();
      console.log(errorData.detail || 'Lỗi từ server')
      return
    }

    const reader = response.body?.getReader();
    if (!reader) {
      console.log("Không lấy dữ liệu trực tiếp được")
      return
    }
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n'); // Tách từng dòng JSON

      for (const line of lines) {
        if (line.trim()) {
          const data = JSON.parse(line);
          setCleaningList(prev => [...prev, data.msg])
          setCleaningCount(data.progress)

          let percent = Math.round(data.progress_percent as number)
          setCleaningPercent(percent)
        }
      }
    }

  }

  const handleScan = async (formData: FormData) => {

    const useFolderPath = formData.get('folderPath') as string
    setExtensions(extensions)
    setLoading(true);
    setError(null);
    try {
      const data = await getSuffixByFolder(useFolderPath);
      setFolderPath(useFolderPath)
      localStorage.setItem('defaultFolderForSearch', useFolderPath)
      setExtensions(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getToOriginal = () => {
    setFileStructure({})
    setCleanLoading(false)
    setExtensions([])
    setFolderPath('')
  }

  const handleSort = async (FormData: FormData) => {
    setError(null)
    setFileStructure({})
    const convert_file_model: Record<string, string> = {}
    for (const extension of extensions) {
      const folderName = FormData.get(extension) as string
      if (folderName.trim() === '')
        continue
      localStorage.setItem(extension, folderName)
      convert_file_model[extension] = folderName
    }

    if (Object.keys(convert_file_model).length === 0) {
      setError("Phải có ít nhất 1 thư mục đã được đặt tên mới có thể dọn dẹp")
      return
    }
    setFileStructure(convert_file_model)
  }
  const defaultSearchFolderPath = typeof window !== 'undefined' ? localStorage?.getItem('defaultFolderForSearch') || '' : '';
  if (cleanLoading) {
    return (
      <div className="flex flex-col h-full animate-in fade-in duration-300 gap-4 min-h-0">
        {/* Header trạng thái */}
        <div className="shrink-0">
          <h2 className="text-lg font-bold text-slate-800">Đang thực hiện dọn dẹp</h2>
          <p className="text-xs text-slate-500 mt-1">Trạng thái: Đang xử lý file {cleaningCount}</p>
        </div>

        {/* Terminal View */}
        <div className="flex-1 bg-slate-900 rounded-xl p-4 overflow-y-auto custom-scrollbar shadow-inner font-mono text-[11px]">
          <ul className="flex flex-col gap-1.5">
            {cleaningList.map((msg, index) => (
              <li key={`${index}-${msg}`} className="text-green-400 wrap-break-word leading-tight">
                <span className="text-slate-500 mr-2">$</span>
                {msg.length > 50 ? msg.substring(0, 50) + '...' : msg}
              </li>
            ))}
          </ul>
        </div>

        {/* Progress Bar hiện đại */}
        <div className="shrink-0 space-y-2">
          <div className="flex justify-between text-[10px] font-bold text-slate-600 uppercase">
            <span>Tiến độ</span>
            <span>{Math.round(cleaningPercent)}%</span>
          </div>
          <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-300 ease-out"
              style={{ width: `${cleaningPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Nút Action */}
        <button
          onClick={getToOriginal}
          disabled={cleaningPercent < 100}
          className={`w-full py-3 rounded-xl font-bold transition-all ${cleaningPercent >= 100
            ? "bg-slate-900 text-white hover:bg-slate-800 shadow-lg cursor-pointer"
            : "bg-slate-200 text-slate-400 cursor-not-allowed"
            }`}
        >
          {cleaningPercent >= 100 ? "Hoàn tất - Quay về" : "Đang dọn dẹp, vui lòng chờ..."}
        </button>
      </div>
    );
  }

  if (Object.keys(fileStructure).length > 0) {
    return (
      <div className="flex flex-col h-full animate-in fade-in duration-300 overflow-hidden">
        <h2 className="text-lg font-bold text-slate-800 mb-4">
          Xác nhận cấu trúc
        </h2>

        {/* Vùng chứa list - dùng flex-1 để chiếm hết không gian, có scroll */}
        <ul className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
          {extensions.map(ext => {
            const targetFolder = fileStructure[ext];
            const hasFolder = ext in fileStructure;

            return (
              <li
                key={`Map - ${ext}`}
                className={`p-3 rounded-xl border ${hasFolder ? 'bg-slate-50 border-slate-200' : 'bg-white border-dashed border-slate-200'}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase bg-slate-200 px-2 py-0.5 rounded">
                    .{ext}
                  </span>
                  {hasFolder ? (
                    <span className="text-blue-600 font-semibold text-sm flex items-center gap-1.5">
                      {targetFolder} <FaArrowRight className="text-[10px]" />
                    </span>
                  ) : (
                    <span className="text-slate-400 text-xs italic">Bỏ qua</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {/* Vùng Button footer */}
        <div className="flex gap-3 mt-4 pt-4 border-t border-slate-100">
          <button
            onClick={() => setFileStructure({})}
            className="px-5 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Quay lại
          </button>
          <button
            onClick={handleCleaning}
            className="cursor-pointer flex-1 bg-slate-900 text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
          >
            Tiến hành dọn dẹp
          </button>
        </div>
      </div>
    );
  }

  const displayFolderPath = (folderPath.length > 50) ? folderPath.slice(0, 50) + '...' : folderPath
  const FieldItem = ({ exc }: { exc: string }) => {
    if (folderPath === '') return null
    const default_item = localStorage?.getItem(exc) || ''
    return (
      <li className="flex flex-col gap-1.5">
        <div className="flex justify-between items-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <span>Đuôi: {exc}</span>
        </div>
        <input
          className="w-full border border-slate-200 px-4 py-2.5 rounded-xl text-sm focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none transition-all placeholder:text-slate-300"
          placeholder={`Tên thư mục cho ${exc}`}
          name={exc}
          defaultValue={default_item}
        />
      </li>
    )
  };
  return (
    <>
      {/* Form nhập Path */}
      <form action={handleScan} className="flex flex-col gap-3 pb-6 border-b border-slate-100">
        <div className="flex gap-2">
          <input
            className="flex-1 border border-slate-300 px-4 py-2.5 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none"
            placeholder="D:\Path\To\Folder"
            defaultValue={defaultSearchFolderPath}
            disabled={loading}
            name="folderPath"
            id="folderPath"
          />
          <button
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {loading ? "Đang quét..." : "Quét"}
          </button>
        </div>
      </form>

      {/* Thông báo lỗi & Trạng thái */}
      {error && <p className="text-red-500 text-sm mt-4 font-medium">{error}</p>}

      {extensions.length <= 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-400 text-sm italic">
          {folderPath.length === 0 ? "Vui lòng nhập địa chỉ thư mục" : "Không tìm thấy file nào"}
        </div>
      ) : (
        <>
          <div className="my-4">
            <h3 className="text-sm font-semibold text-slate-700 truncate">Thư mục: {displayFolderPath}</h3>
            <p className="text-[11px] text-slate-500 mt-2 bg-slate-50 p-3 rounded-lg border border-slate-100 leading-relaxed">
              Hãy đặt tên cho các thư mục con để bắt đầu sắp xếp file tự động.
            </p>
          </div>

          {/* Danh sách cuộn */}
          <div className="flex-1 pr-2 overflow-y-auto custom-scrollbar">
            <form id="sort-form" action={handleSort}>
              <ul className="flex flex-col gap-4">
                {extensions.map(exc => <FieldItem key={`${exc}-${Date.now()}`} exc={exc} />)}
              </ul>
            </form>
          </div>

          {/* Nút xác nhận cuối cùng */}
          <div className="pt-4 border-t border-slate-100">
            <button
              type="submit"
              form="sort-form" // Nút này sẽ submit form có id là sort-form
              className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg cursor-pointer"
            >
              Xác nhận dọn dẹp
            </button>
          </div>
        </>
      )}
    </>

  );
}