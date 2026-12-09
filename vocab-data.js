"use strict";

const VOCAB_DECK = (() => {
  const toeic = [
    ["check the schedule", "kiểm tra lịch", "Please check the schedule before you leave."],
    ["place an order", "đặt hàng", "You can place an order on our website."],
    ["attend a meeting", "tham dự cuộc họp", "I have to attend a meeting at ten."],
    ["make a reservation", "đặt chỗ", "We need to make a reservation for four people."],
    ["take place", "diễn ra", "The training will take place in Room 204."],
    ["receive a package", "nhận một kiện hàng", "Did you receive a package this morning?"],
    ["reschedule a meeting", "dời lịch họp", "We need to reschedule the meeting for Friday."],
    ["fill out a form", "điền biểu mẫu", "Please fill out this form at the front desk."],
    ["arrive early", "đến sớm", "Please arrive early for the interview."],
    ["send a short report", "gửi một báo cáo ngắn", "Send me a short report after the test."],
    ["pick up an order", "đến lấy đơn hàng", "I’ll pick up the order after work."],
    ["check the equipment", "kiểm tra thiết bị", "Please check the equipment before lunch."],
    ["submit an application", "nộp đơn", "You can submit an application online."],
    ["confirm an appointment", "xác nhận lịch hẹn", "I’m calling to confirm your appointment."],
    ["be available", "có sẵn, rảnh", "The meeting room is available after two."],
    ["be out of stock", "hết hàng", "This model is out of stock."],
    ["office supplies", "văn phòng phẩm", "We need to order more office supplies."],
    ["follow the instructions", "làm theo hướng dẫn", "Please follow the instructions on the screen."],
    ["ask for directions", "hỏi đường", "He stopped to ask for directions."],
    ["pay in advance", "trả trước", "You must pay in advance to reserve a room."],
    ["by the end of the day", "chậm nhất vào cuối ngày", "Please send me the file by the end of the day."],
    ["be scheduled for", "được lên lịch vào", "The interview is scheduled for Monday."],
    ["a staff member", "một nhân viên", "A staff member will help you at the entrance."],
    ["a delivery address", "địa chỉ giao hàng", "Is this the correct delivery address?"],
    ["be ready for pickup", "sẵn sàng để nhận", "Your order will be ready for pickup at noon."],
    ["an order number", "mã đơn hàng", "Please write down your order number."],
    ["hold the order", "giữ đơn hàng chờ khách nhận", "We can hold the order until Saturday."],
    ["request a refund", "yêu cầu hoàn tiền", "You can request a refund within 30 days."],
    ["a return policy", "chính sách đổi trả", "Please read our return policy before buying."],
    ["a customer complaint", "khiếu nại của khách hàng", "She replied to a customer complaint this morning."],
    ["an employee ID", "thẻ nhân viên", "Please bring your employee ID on Monday."],
    ["a training session", "buổi đào tạo", "The training session starts at nine."],
    ["a job opening", "vị trí đang tuyển", "There is a job opening in the sales department."],
    ["a work shift", "ca làm việc", "My work shift ends at six."],
    ["an upcoming event", "sự kiện sắp diễn ra", "The email has details about an upcoming event."],
    ["notify the team", "thông báo cho nhóm", "I’ll notify the team if the time changes."],
    ["a project deadline", "hạn chót của dự án", "The project deadline is next Friday."],
    ["prepare a presentation", "chuẩn bị bài thuyết trình", "We need to prepare a presentation for the client."],
    ["review the report", "xem lại báo cáo", "Could you review the report before the meeting?"],
    ["a copy of the invoice", "bản sao hóa đơn", "Please attach a copy of the invoice."],
    ["approve a request", "phê duyệt yêu cầu", "Ms. Lee will approve the request this afternoon."],
    ["meet the requirements", "đáp ứng yêu cầu", "This application meets all the requirements."],
    ["during business hours", "trong giờ làm việc", "Please call us during business hours."],
    ["be temporarily closed", "tạm thời đóng cửa", "The café is temporarily closed for repairs."],
    ["be under repair", "đang được sửa chữa", "The elevator is under repair."],
    ["an alternative route", "tuyến đường thay thế", "Drivers should take an alternative route today."],
    ["a flight delay", "chuyến bay bị chậm", "The airline announced a flight delay."],
    ["depart from", "khởi hành từ", "The train will depart from platform two."],
    ["leave a message", "để lại lời nhắn", "I’m away from my desk. Please leave a message."],
    ["call back", "gọi lại", "Can you call back after lunch?"],
    ["look into the issue", "xem xét vấn đề", "Our team will look into the issue today."],
    ["provide an update", "cung cấp thông tin cập nhật", "I’ll provide an update on Friday."],
    ["attached to the email", "được đính kèm trong email", "The price list is attached to the email."],
    ["on behalf of", "thay mặt cho", "I’m writing on behalf of the support team."],
    ["due to", "do, vì", "The event was delayed due to bad weather."],
    ["instead of", "thay vì", "Please use the side door instead of the main entrance."],
    ["at no extra charge", "không tính thêm phí", "We’ll replace the item at no extra charge."],
    ["a limited-time offer", "ưu đãi có thời hạn", "This is a limited-time offer for new customers."],
    ["compare prices", "so sánh giá", "Let’s compare prices before we buy."],
    ["in good condition", "trong tình trạng tốt", "All the items arrived in good condition."],
    ["receive payment", "nhận thanh toán", "We’ll ship the order after we receive payment."],
    ["a payment method", "phương thức thanh toán", "Please select a payment method."],
    ["make a purchase", "mua hàng", "Customers can make a purchase at the front desk."],
    ["sign an agreement", "ký thỏa thuận", "Both companies will sign the agreement on Tuesday."],
    ["on short notice", "với rất ít thời gian báo trước", "Thanks for joining the call on short notice."],
    ["enroll in a course", "đăng ký một khóa học", "I’d like to enroll in an English course."],
    ["a service fee", "phí dịch vụ", "The price includes a small service fee."],
    ["a supply shortage", "tình trạng thiếu nguồn cung", "A supply shortage delayed production."],
    ["a list of items", "danh sách các món", "I’ve attached a list of items to the email."],
    ["a change of plans", "thay đổi kế hoạch", "There’s been a change of plans for Friday."],
    ["fill in for someone", "làm thay ai đó tạm thời", "Can you fill in for me tomorrow morning?"],
    ["as soon as possible", "sớm nhất có thể", "Please let us know as soon as possible."],
  ];

  const drone = [
    ["check the battery", "kiểm tra pin", "I check the battery before each test."],
    ["four coreless motors", "bốn động cơ coreless", "My mini drone has four coreless motors."],
    ["a spare propeller", "một cánh quạt dự phòng", "I keep a spare propeller in the box."],
    ["the flight controller", "bộ điều khiển bay", "The flight controller reads data from the sensors."],
    ["measure the distance", "đo khoảng cách", "The sensor measures the distance to the floor."],
    ["detect movement", "phát hiện chuyển động", "An optical flow sensor helps detect movement."],
    ["hold a position", "giữ vị trí", "The two sensors help the drone hold a position indoors."],
    ["hover indoors", "bay lơ lửng trong nhà", "The mini drone can hover indoors."],
    ["face the ground", "hướng xuống mặt đất", "The distance sensor faces the ground."],
    ["maintain a fixed height", "duy trì độ cao cố định", "The system helps the drone maintain a fixed height."],
    ["check the connection", "kiểm tra kết nối", "Check the connection if the app stops receiving data."],
    ["send a command", "gửi lệnh", "The computer sends a command to the drone."],
    ["receive data", "nhận dữ liệu", "The app can receive data from the drone."],
    ["open the app", "mở ứng dụng", "Open the app to view the latest readings."],
    ["record the readings", "ghi lại số đo", "I record the readings for each test."],
    ["monitor battery voltage", "theo dõi điện áp pin", "The app helps me monitor battery voltage."],
    ["check the flight log", "xem nhật ký bay", "After the test, I check the flight log."],
    ["share the logs", "chia sẻ các nhật ký", "Linh will share the logs at the meeting."],
    ["compare the results", "so sánh kết quả", "We can compare the results of the two tests."],
    ["a replacement battery", "một viên pin thay thế", "We ordered a replacement battery on Tuesday."],
    ["spare parts", "linh kiện dự phòng", "I keep spare parts next to the workbench."],
    ["update the firmware", "cập nhật firmware", "I’ll update the firmware before the next test."],
    ["report a problem", "báo một sự cố", "Use this form to report a problem."],
    ["schedule a test", "lên lịch thử nghiệm", "We need to schedule a test for next week."],
  ];

  const withIds = (rows, key, category) => rows.map(([phrase, meaning, example], index) => ({
    id: `${key}-${index + 1}`, phrase, meaning, example, category,
  }));
  const droneCards = withIds(drone, "drone", "Drone");
  const core = withIds(toeic, "toeic", "TOEIC").flatMap((card, index) => {
    const match = droneCards[Math.floor(index / 3)];
    return index % 3 === 2 && match ? [card, match] : [card];
  });
  // A tab opened before the service worker updated may still have the old HTML.
  if (typeof VOCAB_EXPANSION === "undefined") return core;
  const conversation = VOCAB_EXPANSION.conversation.map(([phrase, meaning, enId, viId, enAuthor, viAuthor, topic]) => ({
    id: "tatoeba-" + enId, phrase, meaning, category: "Giao tiếp", topic,
    source: { enId, viId, enAuthor, viAuthor },
  }));
  const extraDrone = VOCAB_EXPANSION.drone.map(([phrase, meaning, topic, key]) => ({
    id: "drone-extra-" + key, phrase, meaning, category: "Drone", topic,
  }));

  // Keep existing IDs and the first four cards. Rotate new topics in the default queue.
  const deck = core.slice(0, 4);
  for (let index = 0; index < conversation.length; index += 3) {
    const group = index / 3;
    if (core[group + 4]) deck.push(core[group + 4]);
    deck.push(...conversation.slice(index, index + 3));
    if (extraDrone[group]) deck.push(extraDrone[group]);
  }
  deck.push(...extraDrone.slice(Math.ceil(conversation.length / 3)));
  return deck;
})();
