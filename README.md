# Orbit Video Director

Tạo mô tả cảnh 3D bằng một AI có khả năng trả JSON. Bộ chuyển đổi chạy cục bộ, ghép các khối 3D có chuyển động thành GLB và đóng gói thành dự án Orbit. Bạn có thể dùng kết hợp với 15 mẫu trong trình biên tập.

![Mẫu tua-bin điện gió chuyển động, dựng từ demo.json](preview.jpg)

## Dùng với AI chat

1. Đính kèm [SKILL.md](SKILL.md) vào cuộc trò chuyện hoặc dán toàn bộ nội dung. Nếu AI đọc được kho mã, gửi liên kết trực tiếp tới tệp này.
2. Thử yêu cầu sau.

   > Đọc SKILL.md rồi trả về một JSON cho video dọc 15 giây về cách một cối xay gió hoạt động. Ghép thân tháp, trục và cánh thành mô hình mới. Cho cánh quay quanh trục. Thêm lời đọc tiếng Việt ngắn và dùng hai góc máy.

3. Trong Orbit có nút **Dùng AI khác**, dán kết quả rồi chọn **Dựng trong Orbit**. Bạn cũng có thể lưu JSON thành tệp và dùng nút mở dự án ở bản Orbit đã tích hợp bộ chuyển đổi.
4. Nếu có lỗi, gửi lại đúng thông báo cùng JSON và yêu cầu AI sửa toàn bộ. Kiểm tra hình, thời lượng và lời đọc trước khi xuất.

## Thử không cần AI

Tải bộ này về máy và giải nén. Giữ các tệp trong cùng một thư mục. Mở `index.html` bằng Chrome hoặc Edge, chọn `demo.json`, nhấn **Tạo dự án và mô hình**. Bạn có thể tải từng GLB hoặc mở tệp .orbit bằng Orbit 3D để chỉnh sửa và xuất MP4. Chỉ các cảnh tự ghép có GLB riêng.

## Dùng với AI có quyền chạy lệnh

Nếu có Node.js 22 trở lên, chạy trong thư mục đã giải nén.

```sh
node convert.cjs demo.json demo.orbit
```

Thay tên tệp đầu bằng JSON mới. Lệnh sẽ báo lỗi nếu tệp đích đã có. Không cần cài thư viện ngoài.

## Phạm vi

- Gói này gồm chỉ dẫn cho AI, công cụ chuyển đổi và ví dụ. Để xuất MP4 cần có Orbit 3D hoặc một trình dựng khác có thể nhập GLB. Không có sẵn máy chủ, giọng đọc hay mô hình AI trong gói.
- Công cụ nhận dữ liệu JSON. Không thực thi mã do AI trả về và không tải tài nguyên ngoài. Nội dung bạn gửi cho dịch vụ AI sẽ được dịch vụ đó xử lý.
- Hình khối phù hợp với mô phỏng đơn giản và cảnh cách điệu. Với chủ thể phức tạp, có thể thay mô hình trong Orbit bằng GLB riêng. Giọng đọc có thể làm tăng thời lượng cảnh.
- Muốn chia sẻ qua GitHub, chỉ đưa nội dung của thư mục này lên kho mã. Nếu AI không đọc được liên kết, đính kèm SKILL.md hoặc dán nội dung trực tiếp.
