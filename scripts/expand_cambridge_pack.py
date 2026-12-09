#!/usr/bin/env python3
"""Expand EnglishPath with Cambridge/Oxford/British Council curated A1-B2 lessons, grammar exercises, and academic sources."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GEN_DIR = ROOT / "src" / "data" / "generated"

EXTRA_LESSONS = [
    (
        "a1-13", "A1", "Thói quen & Việc nhà hằng ngày", "Everyday Routines & Chores", "🧹",
        [
            ("wake up", "phrasal verb", "/weɪk ʌp/", "thức dậy", "To stop sleeping.", "I usually wake up at 6:30 a.m.", "Tôi thường thức dậy lúc 6 giờ 30 sáng."),
            ("brush", "verb", "/brʌʃ/", "đánh (răng), chải (tóc)", "To clean or smooth something with a brush.", "Don't forget to brush your teeth.", "Đừng quên đánh răng nhé."),
            ("tidy", "verb", "/ˈtaɪdi/", "dọn dẹp gọn gàng", "To make a place look neat and clean.", "Please tidy your bedroom before dinner.", "Hãy dọn gọn phòng ngủ trước bữa tối."),
            ("laundry", "noun", "/ˈlɔːndri/", "quần áo cần giặt, việc giặt giũ", "Clothes and sheets that need to be washed.", "I do the laundry every Sunday morning.", "Tôi giặt quần áo mỗi sáng Chủ nhật."),
            ("sweep", "verb", "/swiːp/", "quét (nhà)", "To clean a floor using a broom.", "She swept the kitchen floor.", "Cô ấy đã quét sàn bếp."),
            ("iron", "verb", "/ˈaɪən/", "là, ủi (quần áo)", "To make clothes smooth using a hot iron.", "He irons his shirt before work.", "Anh ấy ủi áo sơ mi trước khi đi làm."),
            ("grocery", "noun", "/ˈɡrəʊsəri/", "đồ tạp hóa, thực phẩm", "Food and other goods sold in a supermarket.", "We buy groceries at the local market.", "Chúng tôi mua thực phẩm ở chợ địa phương."),
            ("alarm", "noun", "/əˈlɑːm/", "đồng hồ báo thức", "A device that makes a sound to wake you.", "My alarm rings at seven o'clock.", "Chuông báo thức của tôi reo lúc 7 giờ."),
            ("nap", "noun", "/næp/", "giấc ngủ trưa ngắn", "A short sleep during the day.", "A 20-minute nap gives me energy.", "Ngủ trưa 20 phút giúp tôi có thêm năng lượng."),
            ("routine", "noun", "/ruːˈtiːn/", "thói quen hằng ngày", "The usual order and way you do things.", "A good morning routine helps you focus.", "Thói quen buổi sáng tốt giúp bạn tập trung."),
        ],
    ),
    (
        "a1-14", "A1", "Sở thích & Thời gian rảnh", "Hobbies & Free Time", "🎨",
        [
            ("hobby", "noun", "/ˈhɒbi/", "sở thích", "An activity you enjoy doing in your free time.", "Reading novels is my favorite hobby.", "Đọc tiểu thuyết là sở thích yêu thích của tôi."),
            ("paint", "verb", "/peɪnt/", "vẽ tranh, sơn", "To make a picture using paint.", "She loves to paint landscapes.", "Cô ấy thích vẽ tranh phong cảnh."),
            ("chess", "noun", "/tʃes/", "cờ vua", "A board game for two players.", "We play chess after school.", "Chúng tôi chơi cờ vua sau giờ học."),
            ("garden", "verb", "/ˈɡɑːdn/", "làm vườn", "To work in a garden growing plants.", "My grandfather likes to garden every morning.", "Ông tôi thích làm vườn mỗi sáng."),
            ("jogging", "noun", "/ˈdʒɒɡɪŋ/", "chạy bộ chậm", "Running slowly for exercise.", "Jogging in the park keeps me healthy.", "Chạy bộ trong công viên giúp tôi khỏe mạnh."),
            ("concert", "noun", "/ˈkɒnsət/", "buổi hòa nhạc", "A public performance of music.", "They went to a live concert last night.", "Họ đã đi xem buổi hòa nhạc tối qua."),
            ("puzzle", "noun", "/ˈpʌzl/", "trò chơi ghép hình, câu đố", "A game that tests your thinking.", "This 500-piece puzzle is really fun.", "Bộ ghép hình 500 mảnh này thật thú vị."),
            ("cycling", "noun", "/ˈsaɪklɪŋ/", "đạp xe", "The sport or activity of riding a bicycle.", "Cycling by the river is very relaxing.", "Đạp xe bên sông rất thư giãn."),
            ("bake", "verb", "/beɪk/", "nướng bánh", "To cook food in an oven.", "Let's bake a chocolate cake today.", "Hôm nay chúng ta hãy nướng bánh sô-cô-la nhé."),
            ("craft", "noun", "/krɑːft/", "đồ thủ công", "An activity involving making things by hand.", "She makes paper crafts as gifts.", "Cô ấy làm đồ thủ công bằng giấy làm quà."),
        ],
    ),
    (
        "a2-13", "A2", "Sức khỏe & Lối sống lành mạnh", "Health, Fitness & Wellbeing", "🩺",
        [
            ("symptom", "noun", "/ˈsɪmptəm/", "triệu chứng", "A physical sign of an illness.", "Fever and cough are common symptoms.", "Sốt và ho là những triệu chứng phổ biến."),
            ("prescription", "noun", "/prɪˈskrɪpʃn/", "đơn thuốc", "A doctor's written order for medicine.", "The doctor gave me a prescription.", "Bác sĩ đã kê cho tôi một đơn thuốc."),
            ("nutrition", "noun", "/njuːˈtrɪʃn/", "dinh dưỡng", "The food needed to stay healthy.", "Good nutrition is vital for children.", "Dinh dưỡng tốt rất quan trọng cho trẻ em."),
            ("allergy", "noun", "/ˈælədʒi/", "dị ứng", "A medical condition caused by sensitivity to something.", "I have a mild peanut allergy.", "Tôi bị dị ứng nhẹ với đậu phộng."),
            ("recover", "verb", "/rɪˈkʌvə/", "hồi phục", "To become healthy again after an illness.", "She recovered quickly from the flu.", "Cô ấy đã nhanh chóng hồi phục sau cơn cúm."),
            ("stretch", "verb", "/stretʃ/", "giãn cơ, vươn vai", "To extend your muscles before or after exercise.", "Always stretch before running.", "Luôn giãn cơ trước khi chạy bộ."),
            ("hydration", "noun", "/haɪˈdreɪʃn/", "sự cấp nước", "The process of keeping enough water in your body.", "Proper hydration improves concentration.", "Cấp nước đầy đủ giúp cải thiện sự tập trung."),
            ("balanced", "adjective", "/ˈbælənst/", "cân bằng", "Containing the right amounts of different things.", "Eat a balanced diet every day.", "Hãy ăn một chế độ ăn cân bằng mỗi ngày."),
            ("pharmacy", "noun", "/ˈfɑːməsi/", "hiệu thuốc", "A shop where medicines are prepared and sold.", "Is there a pharmacy near here?", "Có hiệu thuốc nào gần đây không?"),
            ("checkup", "noun", "/ˈtʃekʌp/", "khám sức khỏe tổng quát", "A routine medical examination.", "I schedule a dental checkup twice a year.", "Tôi đặt lịch khám răng hai lần mỗi năm."),
        ],
    ),
    (
        "a2-14", "A2", "Du lịch, Sân bay & Khách sạn", "Travel, Airports & Hotels", "✈️",
        [
            ("itinerary", "noun", "/aɪˈtɪnərəri/", "lịch trình chuyến đi", "A planned route or journey.", "Let's review our travel itinerary.", "Hãy xem lại lịch trình du lịch của chúng ta."),
            ("boarding pass", "noun", "/ˈbɔːdɪŋ pɑːs/", "thẻ lên máy bay", "A document allowing you to get on a plane.", "Please show your passport and boarding pass.", "Vui lòng xuất trình hộ chiếu và thẻ lên máy bay."),
            ("departure", "noun", "/dɪˈpɑːtʃə/", "sự khởi hành", "The act of leaving a place.", "Check the departure time on the screen.", "Hãy kiểm tra giờ khởi hành trên màn hình."),
            ("luggage", "noun", "/ˈlʌɡɪdʒ/", "hành lý", "Bags and suitcases you carry when traveling.", "My luggage weighs 18 kilograms.", "Hành lý của tôi nặng 18 kg."),
            ("reservation", "noun", "/ˌrezəˈveɪʃn/", "sự đặt chỗ trước", "An arrangement to keep a room or seat for you.", "I have a hotel reservation under my name.", "Tôi có đặt phòng khách sạn dưới tên mình."),
            ("customs", "noun", "/ˈkʌstəmz/", "hải quan", "The place at an airport where bags are checked.", "We walked through customs smoothly.", "Chúng tôi đi qua cửa hải quan thuận lợi."),
            ("souvenir", "noun", "/ˌsuːvəˈnɪə/", "quà lưu niệm", "Something you buy to remember a trip.", "I bought a small souvenir from London.", "Tôi đã mua một món quà lưu niệm nhỏ từ London."),
            ("sightseeing", "noun", "/ˈsaɪtsiːɪŋ/", "tham quan ngắm cảnh", "Visiting interesting places as a tourist.", "We spent the afternoon sightseeing.", "Chúng tôi dành cả buổi chiều đi tham quan."),
            ("reception", "noun", "/rɪˈsepʃn/", "quầy lễ tân", "The front desk of a hotel or office.", "Ask at reception for the Wi-Fi password.", "Hãy hỏi quầy lễ tân để lấy mật khẩu Wi-Fi."),
            ("delayed", "adjective", "/dɪˈleɪd/", "bị trễ, bị hoãn", "Happening later than planned.", "Our flight was delayed by one hour.", "Chuyến bay của chúng tôi bị hoãn một tiếng."),
        ],
    ),
    (
        "b1-13", "B1", "Công sở & Kỹ năng nghề nghiệp", "Workplace & Career Skills", "💼",
        [
            ("deadline", "noun", "/ˈdedlaɪn/", "hạn chót", "A time or day by which something must be done.", "We met the project deadline ahead of time.", "Chúng tôi đã hoàn thành trước hạn chót dự án."),
            ("collaborate", "verb", "/kəˈlæbəreɪt/", "hợp tác, cộng tác", "To work together with others on a task.", "Our teams collaborate closely every week.", "Các nhóm của chúng tôi hợp tác chặt chẽ mỗi tuần."),
            ("negotiate", "verb", "/nɪˈɡəʊʃieɪt/", "đàm phán, thương lượng", "To discuss something to reach an agreement.", "She negotiated a better salary package.", "Cô ấy đã thương lượng được mức lương tốt hơn."),
            ("promotion", "noun", "/prəˈməʊʃn/", "sự thăng chức", "A move to a more important job or rank.", "He earned a promotion after two years.", "Anh ấy được thăng chức sau hai năm."),
            ("feedback", "noun", "/ˈfiːdbæk/", "phản hồi, góp ý", "Advice or comments about how well you did.", "Constructive feedback helps us improve.", "Phản hồi mang tính xây dựng giúp chúng ta tiến bộ."),
            ("delegate", "verb", "/ˈdelɪɡeɪt/", "giao phó, ủy quyền", "To give a task or responsibility to someone else.", "Good managers know how to delegate tasks.", "Quản lý giỏi biết cách phân công công việc."),
            ("resume", "noun", "/ˈrezjumeɪ/", "sơ yếu lý lịch (CV)", "A short written account of your education and work.", "Update your resume before applying.", "Hãy cập nhật CV trước khi ứng tuyển."),
            ("productive", "adjective", "/prəˈdʌktɪv/", "năng suất, hiệu quả", "Achieving a lot of useful results.", "We had a very productive meeting today.", "Hôm nay chúng tôi có một cuộc họp rất hiệu quả."),
            ("colleague", "noun", "/ˈkɒliːɡ/", "đồng nghiệp", "A person you work with.", "My colleagues are supportive and friendly.", "Đồng nghiệp của tôi rất nhiệt tình và thân thiện."),
            ("mentor", "noun", "/ˈmentɔː/", "người cố vấn, hướng dẫn", "An experienced person who advises you.", "Having a career mentor is invaluable.", "Có một người cố vấn nghề nghiệp thật vô giá."),
        ],
    ),
    (
        "b1-14", "B1", "Truyền thông & Đời sống số", "Media, News & Digital Life", "📱",
        [
            ("algorithm", "noun", "/ˈælɡərɪðəm/", "thuật toán", "A set of rules a computer uses to solve problems.", "Social media uses an algorithm to suggest videos.", "Mạng xã hội dùng thuật toán để gợi ý video."),
            ("privacy", "noun", "/ˈprɪvəsi/", "quyền riêng tư", "The right to keep personal information secret.", "Protect your online privacy carefully.", "Hãy bảo vệ quyền riêng tư trực tuyến cẩn thận."),
            ("credible", "adjective", "/ˈkredəbl/", "đáng tin cậy", "Able to be believed or trusted.", "Always check if a news source is credible.", "Luôn kiểm tra xem nguồn tin có đáng tin cậy không."),
            ("broadcast", "verb", "/ˈbrɔːdkɑːst/", "phát sóng", "To send out a program on TV, radio, or online.", "The match will be broadcast live tonight.", "Trận đấu sẽ được phát sóng trực tiếp tối nay."),
            ("subscribe", "verb", "/səbˈskraɪb/", "đăng ký theo dõi", "To pay or sign up to receive content regularly.", "Thousands of learners subscribe to this podcast.", "Hàng nghìn người học đăng ký theo dõi podcast này."),
            ("headline", "noun", "/ˈhedlaɪn/", "tiêu đề bài báo", "The title of a news story.", "Read beyond the headline before sharing.", "Hãy đọc kỹ hơn ngoài tiêu đề trước khi chia sẻ."),
            ("viral", "adjective", "/ˈvaɪrəl/", "lan truyền chóng mặt", "Spreading very quickly across the internet.", "Her English study tip went viral overnight.", "Mẹo học tiếng Anh của cô ấy lan truyền chỉ sau một đêm."),
            ("cybersecurity", "noun", "/ˌsaɪbəsɪˈkjʊərəti/", "an ninh mạng", "Measures taken to protect digital systems.", "Cybersecurity is crucial for modern banks.", "An ninh mạng rất quan trọng đối với ngân hàng hiện đại."),
            ("podcast", "noun", "/ˈpɒdkɑːst/", "chương trình âm thanh số", "A digital audio program you can stream or download.", "I listen to a BBC podcast on the bus.", "Tôi nghe podcast của BBC trên xe buýt."),
            ("misinformation", "noun", "/ˌmɪsɪnfəˈmeɪʃn/", "thông tin sai lệch", "False or inaccurate information.", "Fact-checking helps stop misinformation.", "Kiểm chứng sự thật giúp ngăn chặn tin sai lệch."),
        ],
    ),
    (
        "b2-13", "B2", "Học thuật & Tư duy phản biện", "Academic Research & Critical Thinking", "🎓",
        [
            ("hypothesis", "noun", "/haɪˈpɒθəsɪs/", "giả thuyết", "An idea suggested as a starting point for research.", "The experiment confirmed our hypothesis.", "Thí nghiệm đã xác nhận giả thuyết của chúng tôi."),
            ("empirical", "adjective", "/ɪmˈpɪrɪkl/", "thực nghiệm, dựa trên bằng chứng", "Based on observation or experience rather than theory.", "The study provides strong empirical evidence.", "Nghiên cứu cung cấp bằng chứng thực nghiệm mạnh mẽ."),
            ("coherent", "adjective", "/kəʊˈhɪərənt/", "mạch lạc, chặt chẽ", "Logical and easy to understand.", "Write a coherent essay with clear transitions.", "Hãy viết một bài luận mạch lạc với các từ nối rõ ràng."),
            ("synthesize", "verb", "/ˈsɪnθəsaɪz/", "tổng hợp", "To combine different ideas into a connected whole.", "Good scholars synthesize multiple perspectives.", "Học giả giỏi biết tổng hợp nhiều góc nhìn."),
            ("bias", "noun", "/ˈbaɪəs/", "thiên kiến, định kiến", "An unfair preference for or against something.", "Try to avoid personal bias in academic writing.", "Cố gắng tránh thiên kiến cá nhân trong văn học thuật."),
            ("methodology", "noun", "/ˌmeθəˈdɒlədʒi/", "phương pháp luận", "A system of methods used in a study.", "The paper explains its research methodology clearly.", "Bài báo giải thích rõ phương pháp nghiên cứu."),
            ("correlate", "verb", "/ˈkɒrəleɪt/", "tương quan, liên hệ mật thiết", "To have a mutual relationship or connection.", "Sleep quality correlates strongly with memory.", "Chất lượng giấc ngủ tương quan chặt chẽ với trí nhớ."),
            ("paradigm", "noun", "/ˈpærədaɪm/", "mô hình, hệ tư tưởng chuẩn", "A typical example or pattern of something.", "AI has created a new paradigm in education.", "AI đã tạo ra một mô hình mới trong giáo dục."),
            ("scrutinize", "verb", "/ˈskruːtənaɪz/", "xem xét kỹ lưỡng", "To examine something very carefully.", "Reviewers scrutinize every statistical claim.", "Người phản biện xem xét kỹ từng số liệu thống kê."),
            ("plausible", "adjective", "/ˈplɔːzəbl/", "hợp lý, có vẻ đúng", "Seeming reasonable or probable.", "That is a plausible explanation for the trend.", "Đó là một lời giải thích hợp lý cho xu hướng này."),
        ],
    ),
    (
        "b2-14", "B2", "Kinh tế, Xã hội & Phát triển bền vững", "Global Issues & Sustainability", "🌍",
        [
            ("sustainability", "noun", "/səˌsteɪnəˈbɪləti/", "tính bền vững", "The ability to continue without harming the environment.", "Urban sustainability requires green transport.", "Sự bền vững đô thị đòi hỏi giao thông xanh."),
            ("renewable", "adjective", "/rɪˈnjuːəbl/", "có thể tái tạo", "Able to be replaced naturally, such as solar energy.", "Countries are investing heavily in renewable energy.", "Các quốc gia đang đầu tư mạnh vào năng lượng tái tạo."),
            ("inflation", "noun", "/ɪnˈfleɪʃn/", "lạm phát", "A general rise in prices over time.", "High inflation reduces household purchasing power.", "Lạm phát cao làm giảm sức mua của hộ gia đình."),
            ("mitigate", "verb", "/ˈmɪtɪɡeɪt/", "giảm nhẹ, làm dịu bớt", "To make something less harmful or severe.", "Planting trees helps mitigate climate change.", "Trồng cây giúp giảm nhẹ biến đổi khí hậu."),
            ("infrastructure", "noun", "/ˈɪnfrəstrʌktʃə/", "cơ sở hạ tầng", "Basic physical systems like roads and power.", "Modern infrastructure attracts global investors.", "Cơ sở hạ tầng hiện đại thu hút nhà đầu tư toàn cầu."),
            ("inequality", "noun", "/ˌɪnɪˈkwɒləti/", "sự bất bình đẳng", "An unfair difference in wealth or opportunity.", "Education is key to reducing social inequality.", "Giáo dục là chìa khóa giảm bất bình đẳng xã hội."),
            ("subsidy", "noun", "/ˈsʌbsədi/", "tiền trợ cấp, trợ giá", "Money paid by a government to keep prices low.", "The government offers a subsidy for electric cars.", "Chính phủ trợ giá cho xe điện."),
            ("conservation", "noun", "/ˌkɒnsəˈveɪʃn/", "sự bảo tồn", "The protection of nature and wildlife.", "Marine conservation protects coral reefs.", "Bảo tồn biển giúp bảo vệ các rạn san hô."),
            ("resilient", "adjective", "/rɪˈzɪliənt/", "kiên cường, có sức chống chịu", "Able to recover quickly from difficulties.", "Coastal cities must build resilient communities.", "Các thành phố ven biển phải xây dựng cộng đồng kiên cường."),
            ("biodiversity", "noun", "/ˌbaɪəʊdaɪˈvɜːsəti/", "đa dạng sinh học", "The variety of plant and animal life in a habitat.", "Rainforests are essential for global biodiversity.", "Rừng mưa nhiệt đới thiết yếu cho đa dạng sinh học toàn cầu."),
        ],
    ),
]

EXTRA_GRAMMAR = [
    {
        "slug": "a2-used-to",
        "level": "A2",
        "title": "Used to vs Be/Get used to (Cambridge Grammar in Use)",
        "summary": "Phân biệt thói quen trong quá khứ (used to + V) và việc đã/đang quen với điều gì (be/get used to + V-ing/N).",
        "points": [
            "used to + V nguyên mẫu: thói quen/trạng thái trong quá khứ nay không còn nữa (I used to live in Hanoi).",
            "be used to + V-ing / Danh từ: đã quen với việc gì ở hiện tại (I am used to waking up early).",
            "get used to + V-ing / Danh từ: đang dần làm quen với việc gì.",
        ],
        "examples": [
            {"en": "She used to play the piano when she was a child.", "vi": "Cô ấy từng chơi piano khi còn nhỏ."},
            {"en": "I'm used to driving on the left in London.", "vi": "Tôi đã quen lái xe bên trái ở London rồi."},
        ],
        "exercises": [
            {"id": "cam-ut-1", "prompt": "When I was young, I ___ ride my bike to school every day.", "options": ["used to", "am used to", "use to", "was used to"], "answerIndex": 0, "explanation": "Thói quen trong quá khứ + V nguyên mẫu (ride) → used to."},
            {"id": "cam-ut-2", "prompt": "She is used to ___ in a busy city.", "options": ["live", "living", "lived", "lives"], "answerIndex": 1, "explanation": "be used to + V-ing → living."},
            {"id": "cam-ut-3", "prompt": "Did you ___ have long hair?", "options": ["used to", "use to", "using to", "be used to"], "answerIndex": 1, "explanation": "Trong câu hỏi với Did, dùng dạng nguyên mẫu 'use to'."},
            {"id": "cam-ut-4", "prompt": "Don't worry, you will soon ___ the cold weather here.", "options": ["get used to", "used to", "use to", "getting used to"], "answerIndex": 0, "explanation": "will + V nguyên mẫu → get used to (dần quen với)."},
            {"id": "cam-ut-5", "prompt": "There ___ be a cinema on this street, but it closed.", "options": ["used to", "was used to", "is used to", "got used to"], "answerIndex": 0, "explanation": "Trạng thái quá khứ + V (be) → used to."},
            {"id": "cam-ut-6", "prompt": "He isn't used to ___ so much coffee.", "options": ["drink", "drank", "drinking", "drunk"], "answerIndex": 2, "explanation": "isn't used to + V-ing → drinking."},
        ],
    },
    {
        "slug": "b1-reported-speech",
        "level": "B1",
        "title": "Câu tường thuật (Reported Speech — Oxford Practice Grammar)",
        "summary": "Thuật lại lời nói, câu hỏi và yêu cầu của người khác kèm quy tắc lùi thì chuẩn Cambridge/Oxford.",
        "points": [
            "Lùi thì khi động từ tường thuật ở quá khứ (said / told): Present Simple → Past Simple; will → would; can → could.",
            "told + O (told me that...), còn said + (to O) (said that...).",
            "Câu hỏi Yes/No dùng if/whether và đưa về trật tự câu khẳng định (She asked if I liked tea).",
        ],
        "examples": [
            {"en": "He said that he was studying for IELTS.", "vi": "Anh ấy nói rằng anh ấy đang ôn thi IELTS."},
            {"en": "She asked me where I lived.", "vi": "Cô ấy hỏi tôi sống ở đâu."},
        ],
        "exercises": [
            {"id": "ox-rs-1", "prompt": "'I am tired.' → She said that she ___ tired.", "options": ["is", "was", "were", "has been"], "answerIndex": 1, "explanation": "Lùi thì Hiện tại đơn (am) → Quá khứ đơn (was)."},
            {"id": "ox-rs-2", "prompt": "He ___ me that the train was delayed.", "options": ["said", "told", "spoke", "talked"], "answerIndex": 1, "explanation": "Có tân ngữ trực tiếp 'me' → dùng 'told me that...'."},
            {"id": "ox-rs-3", "prompt": "'Will you come?' → He asked ___ I would come.", "options": ["that", "if", "what", "did"], "answerIndex": 1, "explanation": "Câu hỏi Yes/No trong tường thuật dùng 'if' hoặc 'whether'."},
            {"id": "ox-rs-4", "prompt": "'Where do you work?' → She asked me where ___.", "options": ["did I work", "I worked", "do I work", "I work"], "answerIndex": 1, "explanation": "Câu hỏi tường thuật không đảo trợ động từ: where + S + V (lùi thì)."},
            {"id": "ox-rs-5", "prompt": "'I can help you.' → Tom said he ___ help me.", "options": ["can", "could", "will", "may"], "answerIndex": 1, "explanation": "Lùi thì 'can' → 'could'."},
            {"id": "ox-rs-6", "prompt": "'Don't be late!' → The teacher told us ___ late.", "options": ["not to be", "to not be", "don't be", "not being"], "answerIndex": 0, "explanation": "Câu mệnh lệnh phủ định: tell + O + not to V."},
        ],
    },
    {
        "slug": "b2-mixed-conditionals",
        "level": "B2",
        "title": "Câu điều kiện hỗn hợp (Mixed Conditionals — Cambridge B2 First)",
        "summary": "Kết hợp giả thiết quá khứ với kết quả hiện tại (hoặc ngược lại) để đạt điểm cao IELTS/B2.",
        "points": [
            "Quá khứ → Hiện tại: If + Past Perfect (had + V3), S + would/could + V (now).",
            "Ví dụ: If I had studied medicine, I would be a doctor now.",
            "Hiện tại → Quá khứ: If + Past Simple, S + would have + V3.",
        ],
        "examples": [
            {"en": "If she had taken that job, she would be living in London now.", "vi": "Nếu cô ấy nhận công việc đó, giờ cô ấy đã đang sống ở London rồi."},
            {"en": "If I weren't afraid of heights, I would have climbed the tower yesterday.", "vi": "Nếu tôi không sợ độ cao, hôm qua tôi đã leo tháp rồi."},
        ],
        "exercises": [
            {"id": "cam-mc-1", "prompt": "If I had saved more money, I ___ able to buy a car now.", "options": ["would be", "would have been", "will be", "am"], "answerIndex": 0, "explanation": "Kết quả ở hiện tại ('now') → would + V nguyên mẫu (would be)."},
            {"id": "cam-mc-2", "prompt": "If he ___ harder at university, he would have a better job today.", "options": ["studied", "had studied", "studies", "would study"], "answerIndex": 1, "explanation": "Giả thiết trái với quá khứ → Past Perfect (had studied)."},
            {"id": "cam-mc-3", "prompt": "If I ___ better at math, I would have passed last week's exam.", "options": ["am", "were", "had been", "would be"], "answerIndex": 1, "explanation": "Đặc điểm hiện tại trái thực tế → Past Simple (were)."},
            {"id": "cam-mc-4", "prompt": "We wouldn't be lost now if we ___ a map.", "options": ["brought", "had brought", "bring", "would bring"], "answerIndex": 1, "explanation": "Hành động quên mang bản đồ xảy ra trong quá khứ → had brought."},
            {"id": "cam-mc-5", "prompt": "If she hadn't missed the flight, she ___ here with us right now.", "options": ["would be", "would have been", "was", "will be"], "answerIndex": 0, "explanation": "Kết quả ngay lúc này ('right now') → would be."},
            {"id": "cam-mc-6", "prompt": "If they didn't love traveling, they ___ to 20 countries already.", "options": ["wouldn't travel", "wouldn't have been", "won't go", "hadn't gone"], "answerIndex": 1, "explanation": "Kết quả quá khứ → wouldn't have + V3 (wouldn't have been)."},
        ],
    },
    {
        "slug": "b2-inversion-emphasis",
        "level": "B2",
        "title": "Đảo ngữ & Câu chẻ nhấn mạnh (Inversion — IELTS Band 7.5+)",
        "summary": "Dùng đảo ngữ với trạng từ phủ định (Never, Not only, Rarely) để nâng tầm văn phong học thuật.",
        "points": [
            "Trạng từ phủ định đứng đầu câu → đảo trợ động từ lên trước chủ ngữ: Never have I seen...",
            "Not only + trợ ĐT + S + V, but S + also + V.",
            "Câu chẻ (Cleft sentence): It is/was + [thành phần nhấn mạnh] + that/who + ...",
        ],
        "examples": [
            {"en": "Not only did she pass the exam, but she also got the highest score.", "vi": "Cô ấy không chỉ đỗ kỳ thi mà còn đạt điểm cao nhất."},
            {"en": "Rarely have we seen such rapid technological progress.", "vi": "Hiếm khi chúng ta thấy sự tiến bộ công nghệ nhanh đến vậy."},
        ],
        "exercises": [
            {"id": "ielts-inv-1", "prompt": "Never ___ such a breathtaking view before.", "options": ["I have seen", "have I seen", "I saw", "did I saw"], "answerIndex": 1, "explanation": "Never đứng đầu câu → đảo trợ động từ 'have' lên trước 'I'."},
            {"id": "ielts-inv-2", "prompt": "Not only ___ fluent English, but he also speaks Mandarin.", "options": ["he speaks", "does he speak", "speaks he", "did he spoke"], "answerIndex": 1, "explanation": "Not only đứng đầu câu ở Hiện tại đơn → does he speak."},
            {"id": "ielts-inv-3", "prompt": "Rarely ___ to concerts on weekdays.", "options": ["do we go", "we go", "go we", "we do go"], "answerIndex": 0, "explanation": "Rarely đứng đầu câu → đảo trợ động từ 'do' trước 'we'."},
            {"id": "ielts-inv-4", "prompt": "It was John ___ helped me fix the computer.", "options": ["which", "who", "whom", "whose"], "answerIndex": 1, "explanation": "Câu chẻ nhấn mạnh chủ ngữ chỉ người → It was John who..."},
            {"id": "ielts-inv-5", "prompt": "Little ___ that the meeting had been canceled.", "options": ["she knew", "did she know", "knew she", "does she knew"], "answerIndex": 1, "explanation": "Little đứng đầu câu ở Quá khứ đơn → did she know."},
            {"id": "ielts-inv-6", "prompt": "Seldom ___ such a well-researched report.", "options": ["have I read", "I have read", "I read", "am I reading"], "answerIndex": 0, "explanation": "Seldom đứng đầu câu → đảo 'have' lên trước 'I'."},
        ],
    },
]

AUTHORITATIVE_SOURCES = [
    {"name": "Cambridge Dictionary & EVP (A1–B2)", "owner": "Cambridge University Press", "url": "https://dictionary.cambridge.org/"},
    {"name": "Oxford 3000 & Oxford 5000 Word Lists", "owner": "Oxford University Press", "url": "https://www.oxfordlearnersdictionaries.com/wordlists/oxford3000-5000"},
    {"name": "British Council LearnEnglish", "owner": "British Council (CEFR A1–B2)", "url": "https://learnenglish.britishcouncil.org/"},
    {"name": "Longman Communication 3000", "owner": "Pearson Longman", "url": "https://www.ldoceonline.com/"},
    {"name": "CEFR-J Vocabulary Profile 1.5", "owner": "Tono Laboratory, TUFS", "url": "https://github.com/openlanguageprofiles/olp-en-cefrj"},
    {"name": "CMU Pronouncing Dictionary", "owner": "Carnegie Mellon University", "url": "https://github.com/cmusphinx/cmudict"},
    {"name": "Princeton WordNet 3.0", "owner": "Princeton University", "url": "https://wordnet.princeton.edu"},
]


def main():
    lessons_path = GEN_DIR / "lessons.json"
    grammar_path = GEN_DIR / "grammar.json"
    meta_path = GEN_DIR / "meta.json"

    lessons = json.loads(lessons_path.read_text(encoding="utf-8"))
    grammar = json.loads(grammar_path.read_text(encoding="utf-8"))
    meta = json.loads(meta_path.read_text(encoding="utf-8"))

    existing_lesson_ids = {l["id"] for l in lessons}
    for lid, level, title, title_en, icon, words in EXTRA_LESSONS:
        if lid in existing_lesson_ids:
            continue
        word_objs = [
            {
                "id": f"{lid}-{idx:02d}",
                "word": w,
                "pos": pos,
                "ipa": ipa,
                "cefr": level,
                "vi": vi,
                "definition": definition,
                "example": ex_en,
                "exampleVi": ex_vi,
            }
            for idx, (w, pos, ipa, vi, definition, ex_en, ex_vi) in enumerate(words, start=1)
        ]
        lessons.append(
            {
                "id": lid,
                "level": level,
                "title": title,
                "titleEn": title_en,
                "icon": icon,
                "words": word_objs,
            }
        )

    existing_slugs = {g["slug"] for g in grammar}
    for topic in EXTRA_GRAMMAR:
        if topic["slug"] not in existing_slugs:
            grammar.append(topic)

    meta["generatedAt"] = datetime.now(timezone.utc).isoformat()
    meta["lessons"] = len(lessons)
    meta["lessonWords"] = sum(len(l["words"]) for l in lessons)
    meta["grammarTopics"] = len(grammar)
    meta["grammarExercises"] = sum(len(g["exercises"]) for g in grammar)
    meta["sources"] = AUTHORITATIVE_SOURCES

    lessons_path.write_text(json.dumps(lessons, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    grammar_path.write_text(json.dumps(grammar, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    print(
        f"Expanded EnglishPath: {meta['lessons']} lessons ({meta['lessonWords']} words), "
        f"{meta['grammarTopics']} grammar topics ({meta['grammarExercises']} exercises), "
        f"{len(meta['sources'])} authoritative sources."
    )


if __name__ == "__main__":
    main()
