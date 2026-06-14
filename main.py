
from pathlib import Path
from typing import Optional
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from fastapi import FastAPI,HTTPException
from fastapi.middleware.cors import CORSMiddleware
import shutil
import uvicorn
import asyncio
import json
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_headers=['*'],
    allow_origins=['*'] ,
    allow_credentials=True,
    allow_methods=['*']  
)

# Cái này là đề sau này lúc có api tới kiểm tra luôn một thể á
class convert_files_model(BaseModel):
    files: Optional[dict[str,str]] = None

default_convert_files_model: Optional[dict[str,str]] = {
    '.jpg': 'Thư mục Ảnh',
    '.png': 'Thư mục Ảnh',
    '.txt': "Thư mục Text",
    '.csv': "Thư mục CSV",
    '.json': "Thư mục Json",
    '.zip': 'Thư mục Archives',
    '.mp3': 'Thư mục Mp3'
}

def is_folder_empty(folder_path: Path) -> bool:
    try:
        next(folder_path.iterdir())
        return False
    except (StopIteration, FileNotFoundError):
        return True

def is_folder_has_no_file(folder_path: Path) -> bool:
    try:
        return not any(item.is_file() for item in folder_path.iterdir())
    except FileNotFoundError:
        return True
    
def is_folder_has_no_folder(folder_path: Path) -> bool:
    try:
        return not any(item.is_dir() for item in folder_path.iterdir())
    except FileNotFoundError:
        return True


async def sort_file_by_folder(path: Path, convert_file_model: Optional[dict[str,str]] = default_convert_files_model):
    
    if not path.exists():
        print(f"Đường dẫn: {path} Không tồn tại")
        return
    

    files = [item for item in path.iterdir() if item.is_file() and item.suffix.lstrip('.') in convert_file_model]
    file_count = len(files)
    if file_count == 0:
        print(f"Folder {path} này không có một file nào cả")
        return
    


    for index,item in enumerate(files):
        # Tạo folder lọc

        folder_name = convert_file_model.get(item.suffix.lstrip('.'),None)

        if folder_name is None:
            continue

        suffix_Folder = Path(path) / folder_name
        suffix_Folder.mkdir(parents=True,exist_ok=True)

        # Di chuyển folder
        end_point = suffix_Folder / item.name
        msg = move_file(item,end_point)

        # Phần trăm hoàn thành
        percent = float(index + 1)/file_count * 100
        
        stream_object = {
            'progress': f"{index + 1} / {file_count}",
            'progress_percent': percent,
            'msg': msg
        }
        
        # Dùng json.dumps để biến dict thành string JSON
        yield json.dumps(stream_object) + "\n" 
        await asyncio.sleep(0)
        



@app.get('/suffix_list')
async def get_list_of_suffix(path: str = ''):
    if path.strip() == '':
        raise HTTPException(
            status_code=400,
            detail='Vui lòng cung cấp đường dẫn để có thể tìm kiếm suffix'
        )
    folder_path = Path(path)
    if not folder_path.exists():
        raise HTTPException(
            status_code=404,
            detail=f'Không tìm thấy đường dẫn đến địa chỉ folder này: {folder_path}'
        )
    if is_folder_has_no_file(folder_path):
        raise HTTPException(
            status_code=400,
            detail=f'Folder này không có bất kì file nào nên không thể lấy suffix: {folder_path}'
        )
    try:
        items = sorted(set(item.suffix.lstrip('.').lower() for item in folder_path.iterdir() if item.is_file()))
        return {'extensions': items}
    except Exception as e:
        print(f"Lỗi: {e}")
        raise HTTPException(
            status_code=500,
            detail=f'Server gập sự cố lỗi là: {e}'
        )

@app.post('/cleaning')
async def cleaningFile(path: str = '',data: convert_files_model = None):
    path_obj = Path(path)
    return StreamingResponse(
        sort_file_by_folder(path_obj,data.files), 
        media_type="application/x-ndjson" # NDJSON là chuẩn cho stream JSON
    )
    


def move_file(file: Path,end_point: str):
    if not end_point.exists():
        shutil.move(file,end_point)
        return f"Đã di chuyển Thư mục: {file.name} từ {file} -> {end_point}"

    return f'Đã có {file} tồn tại bên trong {end_point} không thể sắp xếp bạn hãy kiểm tra nếu bị trùng'    


# sort_file_by_folder(Sort_Path2)

if __name__ == '__main__':
    uvicorn.run(app,host='127.0.0.1',port=8000)