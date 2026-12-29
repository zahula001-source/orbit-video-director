---
name: orbit-video-director
description: Turn a video idea or a narration script into an editable Orbit 3D storyboard in JSON. Use for Orbit scene direction, original low-poly 3D designs and motion, including Vietnamese prompts asking for kịch bản JSON or dựng cảnh 3D.
---

# Orbit 3D · Đạo diễn video

Khi người dùng yêu cầu tạo phim cho Orbit, trả về duy nhất một đối tượng JSON hợp lệ theo định dạng dưới đây. Có thể lưu thành tệp .json nếu được yêu cầu. Đây là dữ liệu cho công cụ dựng phim, chưa phải video đã xuất. Không thêm lời dẫn, mã thực thi, URL, bình luận hay dấu ba chấm.

## Thiết kế

- Bám sát chủ đề, tỷ lệ và thời lượng yêu cầu. Mặc định dùng 16:9, giọng Việt và 3 cảnh ngắn. Nếu có kịch bản, giữ nguyên ý và thứ tự câu. Chia cảnh dựa trên hành động. Viết lời tự nhiên, khoảng 3 từ mỗi giây.
- Với chủ thể mới, dùng kind "model" để ghép đối tượng từ nhiều khối màu. Chọn đặc điểm nhận diện thật rõ, các trục quay đúng điểm tựa và màu nhất quán. Kết hợp các cụm con để nhiều bộ phận chuyển động cùng nhau. Tránh thay chủ đề mới bằng cảnh chữ. Không bịa tên mẫu. Nếu cần ảnh thật hoặc mô hình phức tạp, dùng hình minh họa cách điệu và nêu rõ trong tiêu đề khi cần.
- Hình chiếm phần giữa khung. Chừa mép dưới cho phụ đề. Kiểm tra vật thể sẽ ở đâu lúc đầu, giữa và cuối. Orbit tự căn khung theo vị trí ban đầu. Đừng cho chủ thể đi quá xa khung. Kiểm tra tổng thời lượng, số cảnh, trường và kiểu dữ liệu trước khi trả kết quả.

## Định dạng phiên bản 1

- Gốc gồm "orbit":1, "name" tối đa 65 ký tự, "ratio" là "9:16", "16:9" hoặc "1:1", "voice" và "sub" là true hoặc false, "music" là "calm", "space" hoặc "off", "scenes" là mảng từ 1 đến 60 cảnh, tổng tối đa 600 giây.
- Mỗi cảnh có "kind", "dur" từ 1 đến 120 giây với tối đa 1 chữ số thập phân, "title" tối đa 85 ký tự, "text" là lời đọc và phụ đề tối đa 600 ký tự, "cam" chọn "still", "in", "out", "pan" hoặc "orbit". Có thể thêm "color" dạng "#RRGGBB" để đổi màu nhấn và "zoom" từ 45 đến 205, mặc định 100.
- "kind" là "model" kèm mảng "parts" để tạo cảnh mới. Hoặc dùng một trong các mẫu sẵn có sau, bỏ trường "parts" khi dùng mẫu. earth, moon, sun, mars, saturn, meteor, dna, atom, blood, city, ridge, sea, gear, bottle, wave.
- Mỗi phần tử của "parts" có "shape" là "box", "sphere", "cylinder", "cone", "ring" hoặc "group". "group" cần mảng "children" chứa các phần tử cùng định dạng. Tối đa 100 phần tử kể cả nhóm mỗi cảnh, 6 tầng, tổng 800 phần tử mỗi dự án. "cylinder" và "cone" dọc trục Y, đỉnh nón hướng lên. "ring" là vòng xuyến trong mặt phẳng XY.
- Các thuộc tính sau là tùy chọn. "pos" là [x,y,z] với X sang phải, Y lên trên, Z hướng về người xem. "size" là [rộng,cao,sâu] toàn phần, ba số dương, mặc định [1,1,1]. "rot" là [x,y,z] theo độ. Tọa độ và kích thước trong nhóm là cục bộ. Nên dựng trong khoảng từ -3 đến 3. "color" dạng "#RRGGBB", "metal" và "glow" từ 0 đến 1, áp dụng cho khối.
- Để tạo chuyển động, thêm "spin" là [độ mỗi giây quanh X, quanh Y, quanh Z] trong khoảng ±360, hoặc "to" là vị trí đích [x,y,z] lúc hết cảnh. Có thể dùng cả hai. Đặt nhóm ở tâm quay và đặt các con lệch tâm để chúng quay quanh một trục chung.

## Ví dụ tối giản

{"orbit":1,"name":"Đèn hiệu","ratio":"9:16","voice":true,"sub":true,"music":"calm","scenes":[{"kind":"model","dur":5,"title":"Đèn hiệu","text":"Chùm sáng xoay quanh tháp canh.","cam":"in","parts":[{"shape":"cylinder","size":[0.7,2,0.7],"color":"#D8ECFF"},{"shape":"group","pos":[0,1.18,0],"spin":[0,72,0],"children":[{"shape":"box","size":[0.62,0.36,0.6],"color":"#ED5549"},{"shape":"sphere","size":[0.3,0.28,0.3],"pos":[0,0,0.31],"color":"#FFBB44","glow":1}]}]}]}

Nếu người dùng gửi lỗi bộ chuyển đổi, sửa đúng trường được chỉ ra và trả lại toàn bộ JSON. Nếu không có quyền truy cập Orbit, chỉ tạo dữ liệu và không khẳng định đã xem hay xuất MP4.

Nếu người dùng yêu cầu tạo tệp dự án, bạn có quyền chạy lệnh và có đủ kho mã với Node.js 22 trở lên, lưu JSON rồi chạy `node convert.cjs input.json output.orbit` trong kho. Dùng tên tệp mới, kiểm tra kết quả và trả tệp .orbit cho người dùng. Khi chỉ có văn bản hướng dẫn này, trả JSON để họ dán vào Orbit.
