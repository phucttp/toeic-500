"use strict";

const STUDY = (() => {
  const resources = {
    toeic: { title: "Câu mẫu TOEIC theo từng Part", source: "IIBC", url: "https://www.iibc-global.org/english/toeic/test/lr/about/format.html", detail: "Ở mục Sample Test, chọn đúng Part trong checklist. Dùng bộ đề của bạn khi cần thêm câu mới." },
    ets: { title: "Câu mẫu và tài liệu luyện TOEIC", source: "ETS", url: "https://www.ets.org/toeic/test-takers/prepare.html", detail: "ETS có câu mẫu tải về. Cho ngày thi thử, chuẩn bị một đề đủ 200 câu kèm audio từ bộ đề bạn dùng." },
    parts: { title: "Bộ phận của multicopter", source: "ArduPilot", url: "https://ardupilot.org/copter/docs/what-you-need.html", detail: "Tìm mục về khung, động cơ và cánh quạt. Đọc tiêu đề và đoạn đầu." },
    features: { title: "ESP-Drone · Các chế độ và cảm biến", source: "Espressif", url: "https://docs.espressif.com/projects/espressif-esp-drone/en/latest/gettingstarted.html#main-features", detail: "Đọc 3–5 dòng trong Main Features hoặc Main Components." },
    data: { title: "ESP-Drone · Theo dõi dữ liệu", source: "Espressif", url: "https://docs.espressif.com/projects/espressif-esp-drone/en/latest/gettingstarted.html#monitor-flight-data", detail: "Đọc một đoạn ngắn về dữ liệu hoặc chỉ số ứng dụng hiển thị." },
    battery: { title: "Pin và nguồn", source: "PX4", url: "https://docs.px4.io/main/en/getting_started/px4_basic_concepts#battery-power", detail: "Đọc phần mở đầu mục Battery/Power. Tìm một câu nói bộ phận nào cấp nguồn." },
    guide: { title: "Các bộ phận và thuật ngữ drone", source: "PX4", url: "https://docs.px4.io/main/en/getting_started/px4_basic_concepts", detail: "Đọc một đoạn thuộc mục Drone Components & Parts." },
  };

  const lessons = [
    {
      title: "My Mini Drone", type: "Mô tả · 5 câu",
      text: "My mini drone has four coreless motors and an ESP32-S3 board. It uses two sensors to help it hover indoors. One sensor measures the distance to the floor. The other detects movement. After a test flight, I check the flight log.",
      words: [["measure the distance", "đo khoảng cách"], ["detect movement", "phát hiện chuyển động"], ["check the flight log", "xem nhật ký bay"]],
      questions: [["How many motors does the drone have?", "Four motors."], ["What does the first sensor measure?", "The distance to the floor."], ["What do I check after a test flight?", "The flight log."]],
    },
    {
      title: "Friday’s Drone Test", type: "Email · kiểu Part 7",
      text: "Hi Linh,\nThe replacement batteries will arrive on Thursday. We’ve moved the drone test from Friday morning to Friday afternoon. Please check the equipment before lunch and send me a short report after the test.\nThanks,\nMinh",
      words: [["replacement batteries", "pin thay thế"], ["check the equipment", "kiểm tra thiết bị"], ["send a short report", "gửi báo cáo ngắn"]],
      questions: [["When will the batteries arrive?", "On Thursday."], ["When will the test take place?", "On Friday afternoon."], ["What should Linh do before lunch?", "Check the equipment."]],
    },
    {
      title: "A Sensor Check", type: "Hội thoại · kiểu Part 3",
      text: "Linh: Do we have time to check the sensor before the meeting?\nMinh: Yes. The meeting starts at ten, and it’s only nine thirty.\nLinh: Great. I’ll bring the drone to the workshop.\nMinh: I’ll open the app and record the readings.",
      words: [["before the meeting", "trước cuộc họp"], ["open the app", "mở ứng dụng"], ["record the readings", "ghi lại số đo"]],
      questions: [["What time does the meeting start?", "At ten."], ["Where will Linh bring the drone?", "To the workshop."], ["What will Minh do?", "Open the app and record the readings."]],
    },
    {
      title: "A Change of Room", type: "Thông báo · kiểu Part 4",
      text: "Good morning, everyone. Today’s equipment training will take place in Room 204 because the main workshop is closed. The session starts at two p.m. Please bring your employee ID and arrive ten minutes early.",
      words: [["take place", "diễn ra"], ["employee ID", "thẻ nhân viên"], ["arrive early", "đến sớm"]],
      questions: [["Where will the training take place?", "In Room 204."], ["Why was the room changed?", "The main workshop is closed."], ["What should participants bring?", "Their employee ID."]],
    },
    {
      title: "An Order Update", type: "Tin nhắn · kiểu Part 7",
      text: "Hi Minh, your order of two sensor boards is ready for pickup. Our shop is open until 6 p.m. today. Please bring your order number. If you can’t come today, we can hold the order until Saturday.",
      words: [["ready for pickup", "sẵn sàng để nhận"], ["order number", "mã đơn hàng"], ["hold the order", "giữ đơn hàng"]],
      questions: [["What did Minh order?", "Two sensor boards."], ["What time does the shop close today?", "At 6 p.m."], ["What should Minh bring?", "His order number."]],
    },
    {
      title: "A Short Test Report", type: "Báo cáo · kiểu Part 7",
      text: "We tested the drone twice on Monday. During the first test, the app stopped receiving data. We checked the connection and started the app again. The second test went well. Linh saved both logs and will share them at tomorrow’s meeting.",
      words: [["receive data", "nhận dữ liệu"], ["check the connection", "kiểm tra kết nối"], ["share the logs", "chia sẻ nhật ký"]],
      questions: [["What happened during the first test?", "The app stopped receiving data."], ["How many tests did the team run?", "Two."], ["When will Linh share the logs?", "At tomorrow’s meeting."]],
    },
  ];

  const phases = [
    { start: 1, end: 4, title: "Bắt nhịp từ đầu", focus: "Part 1–2, Part 5 và câu đơn", goal: "So số câu đúng tuần 1 với tuần 4 trên nhóm câu mới cùng dạng.", lesson: 0 },
    { start: 5, end: 8, title: "Nghe hội thoại ngắn", focus: "Part 2–3, email và thông báo Part 7", goal: "Thứ Bảy làm khoảng 30 câu hỗn hợp và chữa trong cùng buổi.", lesson: 2 },
    { start: 9, end: 13, title: "Làm quen đủ 7 Part", focus: "Thêm Part 4 và Part 6, luyện từng phần có giờ", goal: "Luân phiên một phần Listening và Reading hoàn chỉnh vào buổi 6.", lesson: 3 },
    { start: 14, end: 17, title: "Vào đề đủ", focus: "Làm đề 200 câu và chọn hai dạng yếu nhất", goal: "Làm đề vào tuần 14 và 16. Tuần xen kẽ sửa các dạng mất câu.", lesson: 5 },
    { start: 18, end: 21, title: "Sửa lỗi lặp lại", focus: "Thi thử xen kẽ chữa đề và luyện lại", goal: "Làm đề vào tuần 18 và 20. Ghi số câu đoán và số câu hết giờ.", lesson: 4 },
    { start: 22, end: 26, title: "Chốt mục tiêu 500", focus: "Củng cố câu hay sai và giữ nhịp thi thật", goal: "Tuần 22, 24 và 25 làm đề mới. Nếu có quy đổi riêng của đề, hướng tới 525–550 điểm ước tính. Tuần 26 giảm tải.", lesson: 5 },
  ];

  const topics = [
    ["Bộ phận của drone mini", "four coreless motors", "parts"],
    ["Khung và cánh quạt", "spare parts", "parts"],
    ["Pin và nguồn điện", "check the battery", "battery"],
    ["Các chế độ giữ ổn định", "keep the drone stable", "features"],
    ["Cảm biến khoảng cách", "measure distance", "features"],
    ["Chuyển động trên sàn", "detect movement", "features"],
    ["Giữ độ cao", "maintain a fixed height", "features"],
    ["Giữ vị trí", "hold a position", "features"],
    ["Kết nối drone với ứng dụng", "connect to the app", "guide"],
    ["Gửi lệnh", "send a command", "guide"],
    ["Nhận số đo", "receive sensor data", "data"],
    ["Theo dõi trạng thái", "monitor the status", "data"],
    ["Đọc biểu đồ thử nghiệm", "compare the readings", "data"],
    ["Nhật ký chuyến bay", "record flight data", "data"],
    ["Kiểm tra thiết bị", "check the equipment", "parts"],
    ["Mô tả một trục trặc", "report a problem", "data"],
    ["Tóm tắt kết quả đo", "summarize the results", "data"],
    ["Đặt linh kiện thay thế", "order replacement parts", "parts"],
    ["Theo dõi pin", "monitor battery voltage", "battery"],
    ["Ứng dụng và firmware", "update the firmware", "guide"],
    ["Kiểm tra lại kết nối", "check the connection", "guide"],
    ["Chuẩn bị buổi thử", "schedule a test", "data"],
    ["Dời lịch thử nghiệm", "reschedule the test", "data"],
    ["Gửi báo cáo", "send a short report", "data"],
    ["Cập nhật tiến độ dự án", "share the latest results", "data"],
    ["Ôn các cụm dùng nhiều nhất", "review the flight log", "data"],
  ];

  const firstWeek = [
    ["Part 1 · Mô tả tranh", "Làm 2 câu mẫu hoặc 5 câu nếu đã có bộ đề. Ghi lại động từ nghe được rồi xem giải thích để đối chiếu.", "Part 5 · Tìm động từ chính", "Làm 5 câu. Gạch chủ ngữ và khoanh động từ chính trong từng câu.", 0],
    ["Part 2 · Câu hỏi đơn giản", "Làm 5 câu. Tập nhận ra who, where, when trước khi nghe các đáp án.", "Part 5 · Is/are và has/have", "Làm 5 câu. Viết thêm hai câu với The drone và The motors.", 0],
    ["Part 2 · Nghe lại câu sai", "Nghe lại câu sai hôm trước, rồi thử 5 câu hỏi–đáp mới.", "Part 7 · Đọc email", "Đọc Friday’s Drone Test. Tìm ngày, buổi thử và việc cần làm trước giờ trưa.", 1],
    ["Part 1 · Nghe động từ", "Làm 5 câu. Chú ý hold, carry và place. Đọc theo 2 câu sau khi chữa.", "Part 5 · In, on, at", "Làm 5 câu về nơi chốn hoặc thời gian. Tự viết một ví dụ cho mỗi giới từ.", 0],
    ["Part 2 · Làm và đánh dấu câu đoán", "Làm 5 câu mới. Ghi lại lý do sai của 2 câu dù bạn có chọn đúng nhờ đoán.", "Part 5 và 7 · Chữa lại", "Làm lại 5 câu sai trong tuần. Đọc thêm một thông báo ngắn và tìm giờ hoặc địa điểm.", 1],
    ["Lấy mốc · 10 câu nghe mới", "Làm 10 câu từ Part 1–2, nghe một lượt. Ghi số đúng và số câu đoán.", "Lấy mốc · 10 câu đọc mới", "Làm 10 câu Part 5 và đoạn ngắn. Ghi số đúng và số câu đoán để so lại tuần 4.", 0],
    ["Ôn nhẹ · 3 câu khó", "Nghe lại 3 câu khó nhất tuần. Nghe khi nhìn chữ rồi che chữ nghe lần cuối.", "Ôn nhẹ · Các câu đã chữa", "Đọc lại email và làm lại các câu sai. Nếu đã theo kịp lịch, có thể dùng buổi này để nghỉ.", 1],
  ];

  const listening = [
    ["Part 1 · Mô tả tranh", "Part 2 · Who, where, when", "Part 2 · Câu hỏi Yes/No", "Part 1–2 · Nghe động từ", "Part 2 · Trả lời gián tiếp"],
    ["Part 2 · Nghe từ hỏi", "Part 3 · Người nói và địa điểm", "Part 2 · Câu đề nghị", "Part 3 · Mục đích hội thoại", "Part 3 · Hành động tiếp theo"],
    ["Part 2–3 · Sửa lỗi cũ", "Part 3 · Thông tin cụ thể", "Part 4 · Thông báo ngắn", "Part 4 · Giờ và địa điểm", "Part 3–4 · Cách diễn đạt tương đương"],
    ["Part 2 · Luyện phản xạ", "Part 3 · Mục đích và ngữ cảnh", "Part 4 · Ghi thời gian và địa điểm", "Part 2–3 · Dạng thường sai", "Part 3–4 · Làm một nhóm có giờ"],
  ];
  const reading = [
    ["Part 5 · Chủ ngữ và động từ", "Part 5 · Danh từ và tính từ", "Part 5 · Thì hiện tại và quá khứ", "Part 5 · Giới từ", "Part 7 · Một thông báo ngắn"],
    ["Part 5 · Loại từ", "Part 7 · Email công việc", "Part 5 · Liên từ", "Part 7 · Lịch và thông báo", "Part 5–7 · Đọc lại câu sai"],
    ["Part 5 · Bấm giờ từng nhóm", "Part 7 · Tìm bằng chứng trong bài", "Part 6 · Chọn từ theo ngữ cảnh", "Part 7 · Từ đồng nghĩa", "Part 6–7 · Đọc dưới áp lực thời gian"],
    ["Part 5 · Loại từ và động từ", "Part 7 · Một văn bản", "Part 6 · Liên kết ý giữa hai câu", "Part 7 · Đọc hai văn bản liên quan", "Part 5–7 · Làm một nhóm có giờ"],
  ];
  const mockWeeks = [14, 16, 18, 20, 22, 24, 25];

  function getDay(index) {
    const week = Math.floor(index / 7) + 1;
    const day = index % 7;
    const phaseIndex = phases.findIndex(phase => week <= phase.end);
    const phase = phases[phaseIndex];
    const [topic, phrase, resource] = topics[week - 1];
    let lesson = phase.lesson;
    let blocks;

    if (day === 5 && mockWeeks.includes(week)) {
      blocks = [
        { id: "listen", offset: 0, minutes: 45, title: "Thi thử · Listening", detail: "Mở phần Listening trong một đề đầy đủ kèm audio bạn đã chuẩn bị. Làm 100 câu qua một lượt nghe và đánh dấu câu đoán để mai chữa.", resource: "ets" },
        { id: "read", offset: 45, minutes: 75, title: "Thi thử · Reading", detail: "Làm ngay 100 câu Reading. Ghi số câu bỏ trống vì hết giờ và giữ bài để chữa vào buổi sau.", resource: "ets" },
      ];
    } else {
      const group = Math.min(phaseIndex, 3);
      const column = Math.min(day, 4);
      let listenTitle = listening[group][column];
      let readTitle = reading[group][column];
      const listeningCount = [8, 12, 15, 18][group];
      const readingCount = [8, 10, 12, 15][group];
      let listenDetail = `Làm khoảng ${listeningCount} câu mới. Chữa 3–5 câu sai hoặc đoán bằng lời thoại, sau đó nghe lại khi đã che chữ.`;
      let readDetail = `Làm khoảng ${readingCount} câu hoặc một văn bản đúng dạng. Gạch chỗ giúp bạn chọn đáp án, rồi ghi một lỗi cần ôn lại.`;
      let readingResource = "toeic";
      if (week === 1) {
        [listenTitle, listenDetail, readTitle, readDetail, lesson] = firstWeek[day];
        if (day === 2) readingResource = "lesson";
      } else if (day === 6) {
        listenTitle = mockWeeks.includes(week) ? "Chữa đề · Listening" : "Ôn nhẹ · Nghe lại câu khó";
        listenDetail = "Chọn 3–5 câu sai hoặc đoán. Ghi một nguyên nhân cho mỗi câu và nghe lại mà không nhìn lời thoại.";
        readTitle = mockWeeks.includes(week) ? "Chữa đề · Reading" : "Ôn nhẹ · Đọc lại và học bù";
        readDetail = "Làm lại 5–8 câu sai và gạch bằng chứng. Nếu đã theo kịp lịch, có thể dùng buổi này để nghỉ.";
      } else if (day === 5 && week === 4) {
        listenTitle = "Kiểm tra lại · 10 câu nghe";
        readTitle = "Kiểm tra lại · 10 câu đọc";
        listenDetail = "Làm 10 câu Part 1–2 chưa gặp. So số đúng và số câu đoán với tuần 1.";
        readDetail = "Làm 10 câu mới cùng dạng tuần 1. Ghi số đúng và chọn một điểm ngữ pháp để ôn.";
      } else if (day === 5) {
        listenTitle = "Bấm giờ · Listening";
        readTitle = "Bấm giờ · Reading";
        listenDetail = "Làm một nhóm câu hỗn hợp có bấm giờ, nghe một lượt. Ghi số đúng và số câu đoán.";
        readDetail = "Làm một nhóm Part 5–7 có bấm giờ rồi ghi các câu hết giờ hoặc đọc thiếu chi tiết.";
      }
      blocks = [
        { id: "listen", offset: 0, minutes: 35, title: listenTitle, detail: listenDetail, resource: "toeic" },
        { id: "read", offset: 45, minutes: 30, title: readTitle, detail: readDetail, resource: readingResource },
        { id: "drone", offset: 85, minutes: 25, title: topic, detail: `Đọc 3–6 câu, gạch động từ và viết một câu về drone của bạn với “${phrase}”.`, resource: week === 1 && day < 2 ? "lesson" : resource },
        { id: "words", offset: 110, minutes: 10, title: "Ôn từ vựng bằng thẻ", detail: "Ôn các thẻ tới hạn rồi học tối đa 4 cụm mới. Có thể thêm cụm bạn vừa gặp trong bài nghe hoặc tài liệu drone.", resource: "vocab" },
      ];
      if (week === 1 && day === 2) blocks[2].resource = "features";
      if (day === 5 && week >= 9 && week <= 13) {
        const fullListening = week % 2 === 1;
        blocks = fullListening ? [
          { id: "listen", offset: 0, minutes: 45, title: "Bấm giờ · Listening đủ phần", detail: "Làm 100 câu trong một lượt. Ghi số đúng và số câu đoán.", resource: "ets" },
          { id: "review", offset: 55, minutes: 30, title: "Chữa bài Listening", detail: "Chọn 5 câu để nghe lại bằng lời thoại và ghi lý do sai." },
          { ...blocks[2], offset: 95, minutes: 25 },
        ] : [
          { id: "read", offset: 0, minutes: 75, title: "Bấm giờ · Reading đủ phần", detail: "Làm đủ 100 câu. Ghi số câu bỏ trống vì hết giờ và Part tốn thời gian nhất.", resource: "ets" },
          { id: "review", offset: 85, minutes: 35, title: "Chữa bài Reading", detail: "Chữa 8 câu sai, ghi lại từ khóa trong câu hỏi và bằng chứng trong bài đọc." },
        ];
      }
      if (week === 26 && day !== 6) {
        blocks[0].title = "Ôn nhẹ · Câu nghe hay sai";
        blocks[0].detail = "Chọn 5 câu đã chữa. Nghe lại một lượt rồi xem mình còn vướng từ hoặc âm nào.";
        blocks[1].title = "Ôn nhẹ · Câu đọc hay sai";
        blocks[1].detail = "Làm lại 5 câu từng sai và đọc một email ngắn. Có thể kết thúc buổi sớm khi đã nắm chắc.";
      }
    }

    return { week, day, phase, topic, phrase, resource, lesson, blocks };
  }

  return { resources, lessons, phases, topics, getDay, totalDays: topics.length * 7 };
})();
