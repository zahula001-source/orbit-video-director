---
name: orbit-video-director
description: Dựng video 3D ngắn theo phong cách Orbit Studio từ chủ đề hoặc kịch bản. Use for Vietnamese or English video briefs, original animated 3D storyboards, Orbit JSON and local MP4 export with this kit.
---

# Orbit Studio

Khi được giao chủ đề, hãy tạo video mới theo quy tắc dưới đây. Nếu chỉ có thể trả lời trong chat, trả đúng **một đối tượng JSON** để dán vào Orbit, không thêm lời dẫn, dấu ba chấm, bình luận, mã thực thi hay liên kết. Khi người dùng yêu cầu tệp và bạn có thể chạy công cụ, xem phần xuất tệp cuối trang.

## Phong cách và nhịp dựng

- Luôn ghi `"orbit":1,"style":"studio-v1"`. Mặc định video dọc 9:16, tiếng Việt, 15 giây. Ưu tiên tỷ lệ, ngôn ngữ, thời lượng và lời thoại người dùng đã chọn. Nếu có kịch bản, giữ ý và thứ tự. Dùng 3–5 giây cho mỗi ý, khoảng 2–3 từ mỗi giây. Chia câu theo hành động, cộng lại thời lượng trước khi trả.
- Mở bằng một câu hỏi cụ thể hoặc một hình ảnh gây tò mò. Cho thấy cơ chế hoặc sự thay đổi ở cảnh sau. Kết bằng kết quả nhìn thấy được. Số cảnh phụ thuộc nội dung. Chỉ dùng số liệu đã có cơ sở.
- Mỗi cảnh viết `title` ngắn và `accent` là cụm từ đáng nhớ, khoảng 1–4 từ mỗi dòng. Hai dòng đọc liền có nghĩa. `text` là lời kể, bổ sung ý cho hình. Không lặp nguyên tiêu đề trong phụ đề.
- Dùng `layout:"dark"` để giới thiệu chủ thể hoặc kết quả, `"paper"` khi cần soi cấu tạo hay giải thích. Chọn theo nội dung. Trình dựng đặt tiêu đề Manrope đậm ở trên, dòng nhấn nghiêng màu cam, mô hình trong khung bo góc giữa, phụ đề ở dưới. Nền tối hắt cam với chữ trắng hoặc giấy ô vuông sáng với chữ đen. Không vẽ lại chữ hay logo trong mô hình.
- Chủ đề mới nên dùng `kind:"model"`. Chọn vài đặc điểm nhận diện, giữ bảng màu và tỷ lệ giữa các góc. Đặt bộ phận quay trong một nhóm có tâm đúng trục. Đổi góc, tách chi tiết, cho vật di chuyển hoặc thay mô hình khi câu chuyện đổi ý. Dùng `still` để thấy rõ chuyển động, `orbit` để thấy khối, `in` để nhấn chi tiết. Tránh lia mạnh khi vật đã chuyển động nhanh.
- Orbit tự căn khung theo hình lúc đầu. Kiểm tra mép khung ở đầu, giữa và cuối mỗi cảnh. Hình khối là minh họa cách điệu. Khi cần độ chính xác hay hình thật, đề nghị dùng tài sản riêng trong Orbit nếu định dạng đầu ra cho phép.

## JSON phiên bản 1

- Gốc gồm "orbit":1, "style":"studio-v1", "name" tối đa 65 ký tự, "ratio" là "9:16", "16:9" hoặc "1:1", "voice" và "sub" là true hoặc false, "music" là "calm", "space" hoặc "off", "scenes" từ 1 đến 60 cảnh, tổng tối đa 600 giây. JSON tối đa 1 MB.
- Cảnh gồm "kind", "layout" là "dark" hoặc "paper", "dur" từ 1 đến 120 giây có tối đa 1 số thập phân, "title" tối đa 85 ký tự, "accent" tối đa 42, "text" tối đa 600, "cam" chọn "still", "in", "out", "pan" hoặc "orbit". Tùy chọn "color" dạng "#RRGGBB" cho ánh sáng hoặc màu vật, "zoom" từ 45 đến 205, thường 95–110. Dòng nhấn luôn màu cam.
- Với "model" phải có "parts". Hoặc dùng mẫu có sẵn và bỏ "parts". Bộ xuất MP4 độc lập có dna, atom, blood, city, ridge, sea, gear, bottle. Chỉ khi người dùng dùng ứng dụng Orbit 3D mới thêm earth, moon, sun, mars, saturn, meteor, wave. Với chủ đề chưa có mẫu, tự ghép khối. Không đặt tên kind mới.
- Mỗi phần tử của "parts" có "shape" là "box", "sphere", "cylinder", "cone", "ring" hoặc "group". "group" cần mảng "children" chứa các phần tử cùng định dạng. Tối đa 100 phần tử kể cả nhóm mỗi cảnh, 6 tầng, tổng 800 phần tử mỗi dự án. "cylinder" và "cone" dọc trục Y, đỉnh nón hướng lên. "ring" là vòng xuyến trong mặt phẳng XY.
- Các thuộc tính sau là tùy chọn. "pos" là [x,y,z] với X sang phải, Y lên trên, Z hướng về người xem. "size" là [rộng,cao,sâu] toàn phần, ba số dương, mặc định [1,1,1]. "rot" là [x,y,z] theo độ. Tọa độ và kích thước trong nhóm là cục bộ. Nên dựng trong khoảng từ -3 đến 3. "color" dạng "#RRGGBB", "metal" và "glow" từ 0 đến 1, áp dụng cho khối.
- Để tạo chuyển động, thêm "spin" là [độ mỗi giây quanh X, quanh Y, quanh Z] trong khoảng ±360, hoặc "to" là vị trí đích [x,y,z] lúc hết cảnh. Có thể dùng cả hai. Đặt nhóm ở tâm quay và đặt các con lệch tâm để chúng quay quanh một trục chung.

## Ví dụ một cảnh

{"orbit":1,"style":"studio-v1","name":"Đèn hiệu","ratio":"9:16","voice":true,"sub":true,"music":"calm","scenes":[{"kind":"model","layout":"dark","dur":4,"title":"Vì sao đèn","accent":"chớp theo nhịp?","text":"Chùm sáng xoay quanh đỉnh tháp.","cam":"in","parts":[{"shape":"cylinder","size":[0.7,2,0.7],"color":"#D8ECFF"},{"shape":"group","pos":[0,1.18,0],"spin":[0,90,0],"children":[{"shape":"box","size":[0.62,0.36,0.6],"color":"#ED5549"},{"shape":"sphere","size":[0.3,0.28,0.3],"pos":[0,0,0.31],"color":"#FFBB44","glow":1}]}]}]}

## Xuất tệp khi được yêu cầu

Nếu có quyền chạy lệnh và có [bộ mã đầy đủ](https://github.com/zahula001-source/orbit-video-director), lưu JSON thành tệp mới, ví dụ `input.json`. Dùng `node convert.cjs input.json film.orbit` để kiểm tra và tạo dự án chỉnh sửa được. Để xuất MP4, xem cách cài trong [README](https://github.com/zahula001-source/orbit-video-director#xuất-mp4-từ-kho-mã), rồi chạy `python render.py input.json film.mp4`. Giọng đọc cần thêm `--voice-model` và đường dẫn mô hình Piper tương thích có sẵn. Phụ đề vẫn hoạt động khi thiếu giọng. Giọng dài có thể làm tăng thời lượng.

Khi gặp lỗi, sửa trường được chỉ ra rồi kiểm tra lại. Dùng tên tệp mới và kiểm tra video, âm thanh, thời lượng trước khi giao. Nếu thiếu môi trường chạy, trả JSON đầy đủ. Chỉ nói đã xuất khi thật sự có tệp.
