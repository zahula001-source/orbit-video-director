# Orbit Video Director

**[Hướng dẫn cho AI](SKILL.md)** · [Xem JSON mẫu](demo.json) · [Tải bộ công cụ](https://github.com/zahula001-source/orbit-video-director/archive/refs/heads/main.zip)

Gửi một chủ đề cho AI. AI viết lời, chọn góc máy và ghép mô hình 3D có chuyển động. Orbit giữ kiểu chữ, dòng nhấn cam, khung hình và phụ đề nhất quán. Video mặc định là 9:16, có cả 1:1 và 16:9.

![Ba cảnh của video điện gió, từ cánh quạt qua máy phát đến ngôi nhà](preview.jpg)

## Sao chép câu này cho AI

```text
Đọc https://raw.githubusercontent.com/zahula001-source/orbit-video-director/main/SKILL.md rồi tạo video 15 giây về cách đồng hồ quả lắc hoạt động. Dùng studio-v1, tiếng Việt, tự dựng mô hình mới. Nếu chạy được mã thì dùng kho này xuất MP4, nếu không hãy trả duy nhất JSON cho Orbit.
```

Thay chủ đề và thời lượng tùy ý. Nếu AI không mở được liên kết, đính kèm [SKILL.md](SKILL.md) hoặc dán nội dung tệp. Với AI chỉ trả văn bản, giữ lại phần JSON từ dấu `{` đầu đến dấu `}` cuối.

### Đã có ứng dụng Orbit 3D

Trong Orbit chọn **Dùng AI khác**, dán JSON rồi nhấn **Dựng trong Orbit**. Chỉnh hình, chữ hoặc giọng đọc trước khi bấm **Xuất video**. Có thể mở trực tiếp tệp JSON. Bản Orbit cần hỗ trợ `studio-v1`.

### Chỉ cần tệp dự án hoặc mô hình

Tải bộ công cụ, giải nén và mở `index.html` trong Chrome hoặc Edge. Dán JSON hoặc chọn `demo.json`, bấm **Tạo dự án và mô hình**. Tải dự án `.orbit` hoặc từng mô hình `.glb` tự ghép. Bước này chạy ngoại tuyến, không cần cài gói.

Với Node.js 22 trở lên, chạy lệnh sau trong thư mục của bộ công cụ để tạo dự án tương đương. Chọn tên đầu ra mới.

```sh
node convert.cjs demo.json demo.orbit
```

## Xuất MP4 từ kho mã

AI có quyền chạy lệnh hoặc người dùng có thể dựng video trực tiếp trên máy. Cần Python 3.10 trở lên, npm, Chrome có WebGL 2 và FFmpeg có libx264 trong PATH. Cài thư viện một lần trong thư mục đã giải nén.

```sh
npm ci --ignore-scripts
python -m pip install playwright
python render.py demo.json demo.mp4
```

Thay `demo.json` bằng JSON mới. Lệnh mặc định xuất 720p, 30 fps, kèm phụ đề và nhạc nếu bật. Chọn `--size 540 --fps 24` cho bản nháp hoặc `--size 1080` cho Full HD. Có thể chọn Edge bằng `--browser msedge` hoặc Chromium của Playwright bằng `--browser chromium` sau khi cài trình duyệt đó. Lệnh không ghi đè tệp có sẵn.

**Giọng đọc là tùy chọn.** Khi có `piper-tts`, một mô hình giọng Việt tương thích và tệp cấu hình `.onnx.json` cạnh mô hình, để `"voice":true` và dùng đường dẫn của bạn. Kho không chứa giọng đọc. Nếu không truyền mô hình, lệnh bỏ qua thuyết minh. Lời dài có thể khiến cảnh dài thêm.

```sh
python render.py demo.json demo-voice.mp4 --voice-model "voice/vi_VN-vais1000-medium.onnx"
```

## Khả năng và giới hạn

- Bộ dựng độc lập hỗ trợ mô hình mới ghép từ khối, nhóm, phép quay và dịch chuyển cùng 8 cảnh có sẵn trong [SKILL.md](SKILL.md). Bảy cảnh cần bản đồ bề mặt hoặc nền sao chỉ có trong ứng dụng Orbit đầy đủ. Ứng dụng biên tập riêng không nằm trong kho này.
- Mô hình cách điệu phù hợp với video giải thích. Với chủ thể cần hình thật, có thể thay bằng GLB hoặc ảnh riêng trong Orbit. Hãy xem thử hình, kiến thức và nhịp lời đọc trước khi đăng.
- Dự án cũ bỏ trường `style` vẫn dùng bố cục cổ điển. Trình chuyển đổi kiểm tra JSON và không chạy mã do AI tạo. Nếu báo lỗi, gửi lại thông báo và JSON cho AI để sửa.
- Phần dựng chạy cục bộ, không cần khóa API. Dịch vụ AI bạn chọn có thể tính phí. Chỉ gửi dữ liệu bạn muốn chia sẻ với dịch vụ đó.
- Chạy `npm test` để kiểm tra ví dụ, định dạng, mô hình và tương thích dự án cũ. [editorial.js](editorial.js) quy định khung và chữ, [engine.js](engine.js) dựng cảnh Three.js, [orbit.js](orbit.js) chuyển JSON thành dự án và GLB.
