"""Calculator definitions shared by navigation, localized URLs, and rendering."""

import json
from pathlib import Path

from content.locale_config import ALL_LOCALES


def _locale_text(*labels):
    return dict(zip(ALL_LOCALES, labels, strict=True))


# First number, last number, hub, engine asset.
SECTIONS = (
    (1, 15, 'pay-work', 'work'),
    (16, 30, 'finance', 'finance'),
    (31, 40, 'housing', 'finance'),
    (41, 55, 'math', 'everyday'),
    (56, 65, 'anniversary', 'dates'),
    (66, 75, 'health-family', 'dates'),
    (76, 85, 'transport', 'everyday'),
    (86, 95, 'daily-tools', 'everyday'),
    (96, 100, 'digital', 'everyday'),
    (101, 110, 'finance', 'money2'),
    (111, 120, 'pay-work', 'money2'),
    (121, 130, 'tax', 'money2'),
    (131, 140, 'housing', 'home2'),
    (141, 150, 'education', 'home2'),
    (151, 160, 'math', 'utility2'),
    (161, 170, 'health-family', 'body2'),
    (171, 180, 'sports', 'body2'),
    (181, 190, 'digital', 'utility2'),
    (191, 197, 'daily-tools', 'utility2'),
    (198, 199, 'pets', 'body2'),
    (200, 200, 'daily-tools', 'utility2'),
    (201, 210, 'construction', 'build3'),
    (211, 220, 'math', 'math3'),
    (221, 230, 'statistics', 'math3'),
    (231, 240, 'physics', 'build3'),
    (241, 250, 'energy', 'build3'),
    (251, 260, 'photo-video', 'math3'),
    (261, 270, 'cooking', 'supply3'),
    (271, 280, 'logistics', 'supply3'),
    (281, 290, 'productivity', 'worktravel3'),
    (291, 300, 'transport', 'worktravel3'),
    (301, 310, 'math', 'unitcraft4'),
    (311, 320, 'digital', 'itmath4'),
    (321, 330, 'math', 'itmath4'),
    (331, 340, 'chemistry', 'scienceauto4'),
    (341, 350, 'automotive', 'scienceauto4'),
    (351, 360, 'gardening', 'gardenmarket4'),
    (361, 370, 'pets', 'gardenmarket4'),
    (371, 380, 'marketing', 'gardenmarket4'),
    (381, 390, 'crafts', 'unitcraft4'),
    (391, 400, 'audio', 'unitcraft4'),
    (401, 410, 'text-tools', 'textweb5'),
    (411, 420, 'web-seo', 'textweb5'),
    (421, 430, 'game-math', 'textweb5'),
    (431, 440, 'size-fit', 'sizeindustry5'),
    (441, 450, 'energy', 'sizeindustry5'),
    (451, 460, 'manufacturing', 'sizeindustry5'),
    (461, 470, 'finance', 'finbuild5'),
    (471, 480, 'construction', 'finbuild5'),
    (481, 490, 'everyday-tools', 'lifehealth5'),
    (491, 500, 'health-family', 'lifehealth5'),
)
KOREA_ONLY = frozenset((1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 21, 22, 28, 32,
                       33, 34, 35, 36, 37, 38, 40, 59, 79, 80, 91, 92, 93, 94,
                       111, 112, 116, 117, 118, 120, 121, 122, 128, 130,
                       131, 132, 133, 136, 140, 141, 144, 147, 191, 193))
CATALOG_LASTMOD = '2026-12-01'
CATALOG_500_LASTMOD = '2026-12-03'
NEW_HUB_TITLES = {
    'text-tools': _locale_text('AI·텍스트', 'AI & text', 'AI・テキスト', 'IA y texto', 'IA e texto', 'AI 与文本'),
    'web-seo': _locale_text('SEO·웹사이트', 'SEO & websites', 'SEO・ウェブサイト', 'SEO y sitios web', 'SEO e sites', 'SEO 与网站'),
    'game-math': _locale_text('게임·확률', 'Gaming & probability', 'ゲーム・確率', 'Juegos y probabilidad', 'Jogos e probabilidade', '游戏与概率'),
    'size-fit': _locale_text('패션·사이즈', 'Fashion & sizing', 'ファッション・サイズ', 'Moda y tallas', 'Moda e tamanhos', '服饰与尺码'),
    'manufacturing': _locale_text('제조·산업', 'Manufacturing & industry', '製造・産業', 'Fabricación e industria', 'Manufatura e indústria', '制造与工业'),
    'everyday-tools': _locale_text('추첨·생성·타이머', 'Draws, generators & timers', '抽選・生成・タイマー', 'Sorteos, generadores y temporizadores', 'Sorteios, geradores e temporizadores', '抽签、生成与计时'),
    'pay-work': _locale_text('직장·급여', 'Work & pay', '仕事・給与', 'Trabajo y salario', 'Trabalho e salário', '工作与工资'),
    'housing': _locale_text('부동산·주거', 'Housing', '住宅・不動産', 'Vivienda', 'Imóveis e moradia', '住房与房产'),
    'transport': _locale_text('교통·여행', 'Travel & transport', '交通・旅行', 'Viajes y transporte', 'Viagens e transporte', '交通与旅行'),
    'digital': _locale_text('디지털·개발', 'Digital & developer tools', 'デジタル・開発', 'Herramientas digitales y de desarrollo', 'Ferramentas digitais e de desenvolvimento', '数字与开发工具'),
    'construction': _locale_text('건축·인테리어', 'Building & interiors', '建築・内装', 'Construcción e interiores', 'Construção e interiores', '建筑与室内'),
    'statistics': _locale_text('통계·데이터', 'Statistics & data', '統計・データ', 'Estadística y datos', 'Estatística e dados', '统计与数据'),
    'physics': _locale_text('물리·역학', 'Physics & mechanics', '物理・力学', 'Física y mecánica', 'Física e mecânica', '物理与力学'),
    'energy': _locale_text('전기·에너지', 'Electricity & energy', '電気・エネルギー', 'Electricidad y energía', 'Eletricidade e energia', '电力与能源'),
    'photo-video': _locale_text('사진·영상·디자인', 'Photo, video & design', '写真・映像・デザイン', 'Foto, video y diseño', 'Foto, vídeo e design', '摄影、视频与设计'),
    'cooking': _locale_text('요리·베이킹', 'Cooking & baking', '料理・製パン', 'Cocina y panadería', 'Culinária e panificação', '烹饪与烘焙'),
    'logistics': _locale_text('물류·배송', 'Logistics & shipping', '物流・配送', 'Logística y envíos', 'Logística e frete', '物流与配送'),
    'productivity': _locale_text('생산성·업무', 'Work & productivity', '仕事・生産性', 'Trabajo y productividad', 'Trabalho e produtividade', '工作与生产率'),
    'chemistry': _locale_text('화학·과학', 'Chemistry & science', '化学・科学', 'Química y ciencia', 'Química e ciência', '化学与科学'),
    'automotive': _locale_text('자동차·정비', 'Cars & maintenance', '自動車・整備', 'Autos y mantenimiento', 'Carros e manutenção', '汽车与保养'),
    'gardening': _locale_text('원예·농업', 'Gardening & farming', '園芸・農業', 'Jardinería y agricultura', 'Jardinagem e agricultura', '园艺与农业'),
    'marketing': _locale_text('마케팅·광고', 'Marketing & advertising', 'マーケティング・広告', 'Marketing y publicidad', 'Marketing e publicidade', '营销与广告'),
    'crafts': _locale_text('생활·취미', 'Crafts & hobbies', '暮らし・趣味', 'Manualidades y aficiones', 'Artesanato e hobbies', '手工与爱好'),
    'audio': _locale_text('음악·오디오', 'Music & audio', '音楽・音響', 'Música y audio', 'Música e áudio', '音乐与音频'),
}
NEW_HUB_DESCRIPTIONS = {
    'text-tools': _locale_text('글자 수와 토큰을 추정하고 두 텍스트를 비교하거나 정리합니다.', 'Count characters, estimate tokens and compare or clean up text.', '文字数とトークンを数え、テキストを比較・整理します。', 'Cuenta caracteres, estima tokens, compara y limpia textos.', 'Conte caracteres, estime tokens e compare ou organize textos.', '统计字符、估算令牌并比较和整理文本。'),
    'web-seo': _locale_text('검색 제목과 설명을 미리 보고 사이트맵, UTM, 다국어 태그를 만듭니다.', 'Preview search metadata and build sitemaps, campaign URLs and language tags.', '検索メタ情報を確認し、サイトマップ、UTM、言語タグを作成します。', 'Previsualiza metadatos y crea mapas del sitio, URL de campaña y etiquetas de idioma.', 'Visualize metadados e gere sitemaps, URLs de campanha e etiquetas de idioma.', '预览搜索元数据并生成站点地图、营销链接与语言标签。'),
    'game-math': _locale_text('뽑기와 강화 성공률, 전투 피해량, 경험치와 레이팅을 계산합니다.', 'Estimate pull and upgrade odds, damage, experience and ratings.', 'ガチャ・強化の確率、ダメージ、経験値とレーティングを計算します。', 'Calcula probabilidades de sorteos y mejoras, daño, experiencia y puntuaciones.', 'Calcule chances de sorteios e melhorias, dano, experiência e pontuações.', '计算抽卡和强化概率、伤害、经验值与评级。'),
    'size-fit': _locale_text('신발, 의류, 반지와 액세서리 치수를 비교합니다.', 'Compare shoe, clothing, ring and accessory sizes.', '靴、服、指輪とアクセサリーのサイズを比較します。', 'Compara tallas de calzado, ropa, anillos y accesorios.', 'Compare tamanhos de calçados, roupas, anéis e acessórios.', '比较鞋服、戒指及配饰的尺寸。'),
    'manufacturing': _locale_text('설비 효율, 공정 수율, 생산능력과 금속 자재 무게를 계산합니다.', 'Calculate equipment effectiveness, yield, capacity and metal weights.', '設備効率、歩留まり、生産能力や金属材料重量を計算します。', 'Calcula eficiencia de equipos, rendimiento, capacidad y peso de metales.', 'Calcule eficiência de equipamentos, rendimento, capacidade e peso de metais.', '计算设备效率、良率、产能及金属材料重量。'),
    'everyday-tools': _locale_text('추첨, 팀 나누기, QR·바코드 생성과 시간 재기를 이용합니다.', 'Draw names, divide teams, generate QR codes and barcodes, or use a timer.', '抽選・チーム分け、QRやバーコードの生成、時間計測を行います。', 'Sortea nombres, forma equipos, crea códigos QR y de barras o usa un temporizador.', 'Sorteie nomes, monte equipes, gere códigos QR e de barras ou use um temporizador.', '进行抽签、分组，生成二维码和条码或使用计时器。'),
    'pay-work': _locale_text('급여와 수당, 근속연수와 휴가를 확인합니다.', 'Calculate pay, allowances, and length of service.', '給与や手当、勤続期間を計算します。', 'Calcula el salario, los complementos y la antigüedad.', 'Calcule salário, adicionais e tempo de serviço.', '计算工资、津贴和工龄。'),
    'housing': _locale_text('면적을 환산하고 부동산 거래비용과 임대 수익률을 계산합니다.', 'Convert floor area and estimate rental returns.', '面積を換算し、賃貸利回りを計算します。', 'Convierte superficies y estima el rendimiento del alquiler.', 'Converta áreas e estime o rendimento do aluguel.', '换算建筑面积并估算租赁收益率。'),
    'transport': _locale_text('차량 연비, 주유비, 충전 비용과 여행 경비를 계산합니다.', 'Calculate fuel economy, charging costs, and travel expenses.', '燃費、充電費用、旅行予算を計算します。', 'Calcula el consumo, el costo de carga y los gastos de viaje.', 'Calcule consumo, recarga e despesas de viagem.', '计算油耗、充电费用和旅行预算。'),
    'digital': _locale_text('콘텐츠 수익, 다운로드 시간, 영상 용량과 화면 비율을 계산합니다.', 'Estimate content revenue, download time, video size, and screen ratios.', 'コンテンツ収益、ダウンロード時間、動画容量、画面比率を計算します。', 'Estima ingresos, tiempo de descarga, tamaño de video y proporciones de pantalla.', 'Estime receita, tempo de download, tamanho de vídeo e proporções de tela.', '估算内容收益、下载时间、视频大小和屏幕比例。'),
    'construction': _locale_text('페인트, 벽지, 타일과 바닥재 수량을 계산하고 공간 치수를 확인합니다.', 'Estimate paint, wallpaper, tile and flooring quantities and check room dimensions.', '塗料・壁紙・タイル・床材の必要量や部屋の寸法を計算します。', 'Estima pintura, papel pintado, azulejos, suelos y dimensiones de habitaciones.', 'Estime tinta, papel de parede, azulejos, pisos e medidas de ambientes.', '估算油漆、墙纸、瓷砖和地板材料用量，并计算空间尺寸。'),
    'statistics': _locale_text('표본 크기, 신뢰구간, 상관관계와 확률을 계산합니다.', 'Calculate sample size, confidence intervals, correlations and probabilities.', '標本サイズ、信頼区間、相関、確率を計算します。', 'Calcula el tamaño muestral, intervalos de confianza, correlaciones y probabilidades.', 'Calcule tamanho de amostra, intervalos de confiança, correlações e probabilidades.', '计算样本量、置信区间、相关系数与概率。'),
    'physics': _locale_text('힘과 에너지, 가속도, 압력 등 역학 공식을 입력값으로 확인합니다.', 'Explore force, energy, acceleration and pressure with mechanics formulas.', '力、エネルギー、加速度、圧力などの力学を計算します。', 'Explora fuerza, energía, aceleración y presión con fórmulas de mecánica.', 'Explore força, energia, aceleração e pressão com fórmulas de mecânica.', '通过力学公式计算力、能量、加速度和压力。'),
    'energy': _locale_text('전기저항과 전압을 계산하고, 에너지와 물 사용량 및 탄소배출량을 추정합니다.', 'Calculate resistance and voltage, or estimate energy use, water use and carbon emissions.', '抵抗と電圧を計算し、エネルギーや水の使用量と炭素排出量を見積もります。', 'Calcula resistencia y voltaje, y estima consumo de energía y agua y emisiones de carbono.', 'Calcule resistência e tensão e estime consumo de energia e água e emissões de carbono.', '计算电阻和电压，估算能源、水资源用量和碳排放。'),
    'photo-video': _locale_text('렌즈 화각과 노출, 영상 프레임, 인쇄 크기와 색상 대비를 계산합니다.', 'Calculate lens angle, exposure, video frames, print size and color contrast.', '画角、露出、映像フレーム、印刷寸法、色のコントラストを計算します。', 'Calcula ángulo de visión, exposición, fotogramas, tamaño impreso y contraste.', 'Calcule ângulo de visão, exposição, quadros de vídeo, impressão e contraste.', '计算镜头视角、曝光、视频帧、打印尺寸与色彩对比度。'),
    'cooking': _locale_text('반죽과 커피의 배합 비율, 소금 농도와 요리 원가를 계산합니다.', 'Calculate dough and coffee ratios, salt concentration and recipe costs.', '生地やコーヒーの比率、塩分濃度、レシピ原価を計算します。', 'Calcula proporciones de masa y café, concentración de sal y costos de recetas.', 'Calcule proporções de massa e café, concentração de sal e custos de receitas.', '计算面团与咖啡配比、盐浓度和菜谱成本。'),
    'logistics': _locale_text('상자와 팔레트 적재량, 재고 기준과 운송비를 계산합니다.', 'Calculate carton volume, pallet capacity, inventory targets and freight costs.', '箱・パレットの積載量、在庫基準、運賃を計算します。', 'Calcula volumen de cajas, capacidad de palés, inventario y costos de transporte.', 'Calcule volume de caixas, capacidade de paletes, estoque e frete.', '计算纸箱体积、托盘容量、库存指标和运输成本。'),
    'productivity': _locale_text('업무 시간과 회의 비용, 프로젝트 일정과 진행률을 계산합니다.', 'Calculate work allocation, meeting costs, project dates and progress.', '作業時間配分、会議コスト、完了予定日、進捗率を計算します。', 'Calcula horas de trabajo, costo de reuniones, fechas y avance de proyectos.', 'Calcule distribuição de tempo, custo de reuniões, prazos e progresso.', '计算工作时间分配、会议成本、项目日期和进度。'),
    'chemistry': _locale_text('몰농도와 분자량, 기체 상태, 열량을 일반 과학 공식으로 계산합니다.', 'Calculate concentration, molecular mass, ideal-gas properties and heat with classroom formulas.', 'モル濃度や分子量、気体の状態、熱量を標準式で計算します。', 'Calcula concentración, masa molecular, gases ideales y calor con fórmulas educativas.', 'Calcule concentração, massa molecular, gases ideais e calor com fórmulas didáticas.', '用基础科学公式计算浓度、分子量、理想气体状态与热量。'),
    'automotive': _locale_text('타이어와 휠 치수를 비교하고 엔진 제원과 자동차 유지비를 계산합니다.', 'Compare tire and wheel dimensions and estimate engine figures and vehicle ownership costs.', 'タイヤとホイールの寸法を比較し、エンジン諸元や維持費を計算します。', 'Compara neumáticos y ruedas y calcula datos del motor y costos del vehículo.', 'Compare pneus e rodas e estime dados do motor e custos do carro.', '比较轮胎和车轮尺寸，估算发动机参数及养车成本。'),
    'gardening': _locale_text('화분과 텃밭의 흙, 씨앗, 관수량과 예상 수확량을 계산합니다.', 'Calculate soil, seed, irrigation water and estimated harvest for gardens.', '鉢や菜園の用土、種、かん水量、推定収穫量を計算します。', 'Calcula tierra, semilla, riego y cosecha estimada para huertos.', 'Calcule solo, sementes, irrigação e colheita estimada para hortas.', '计算园艺用土、种子、灌溉量与预计产量。'),
    'marketing': _locale_text('광고비와 매출을 비교하고 클릭, 전환, 고객 획득 비용을 계산합니다.', 'Compare advertising cost and revenue and calculate click, conversion and acquisition metrics.', '広告費と売上を比較し、クリック、コンバージョン、顧客獲得費を計算します。', 'Compara gastos e ingresos publicitarios y calcula clics, conversiones y adquisición.', 'Compare gastos e receitas de publicidade e calcule cliques, conversões e aquisição.', '比较广告成本和收入，计算点击、转化及获客指标。'),
    'crafts': _locale_text('뜨개질 실과 원단, 3D 프린팅 재료와 왁스 용량을 계산합니다.', 'Estimate yarn, fabric, 3D-printing material and candle wax for a project.', '毛糸、生地、3Dプリント材料、キャンドル用ワックス量を計算します。', 'Calcula hilo, tela, material de impresión 3D y cera para proyectos.', 'Calcule fio, tecido, material de impressão 3D e cera para seus projetos.', '估算手工项目的毛线、布料、3D 打印耗材与蜡用量。'),
    'audio': _locale_text('템포와 음표 길이, 피치, 오디오 딜레이와 파일 용량을 계산합니다.', 'Calculate tempo, note duration, pitch, audio delay and file sizes.', 'テンポ、音符の長さ、音程、音響遅延、ファイル容量を計算します。', 'Calcula tempo, duración de notas, tono, retardo y tamaño de audio.', 'Calcule andamento, duração de notas, afinação, atraso e tamanho de áudio.', '计算速度、音符时值、音高、音频延时与文件大小。'),
}


HUB_CATALOG_TITLES = {
    **NEW_HUB_TITLES,
    'education': _locale_text('교육·시험', 'Education & exams', '教育・試験', 'Educación y exámenes', 'Educação e provas', '教育与考试'),
    'pets': _locale_text('반려동물·수족관', 'Pets & aquariums', 'ペット・水槽', 'Mascotas y acuarios', 'Animais e aquários', '宠物与水族'),
    'sports': _locale_text('운동·스포츠', 'Sports & training', 'スポーツ・トレーニング', 'Deporte y entrenamiento', 'Esportes e treino', '运动与训练'),
    'tax': _locale_text('세금·사업', 'Tax & business', '税金・事業', 'Impuestos y negocios', 'Impostos e negócios', '税务与经营'),
    'finance': _locale_text('금융·투자', 'Finance & investing', '金融・投資', 'Finanzas e inversión', 'Finanças e investimentos', '金融与投资'),
    'math': _locale_text('수학·단위 변환', 'Math & conversions', '数学・単位換算', 'Matemáticas y conversiones', 'Matemática e conversões', '数学与单位换算'),
    'health-family': _locale_text('건강·신체', 'Health & body', '健康・身体', 'Salud y cuerpo', 'Saúde e corpo', '健康与身体'),
    'daily-tools': _locale_text('쇼핑·생활비', 'Shopping & expenses', '買い物・生活費', 'Compras y gastos', 'Compras e despesas', '购物与生活开支'),
}
HUB_CATALOG_DESCRIPTIONS = {
    **NEW_HUB_DESCRIPTIONS,
    'education': _locale_text('학점과 시험 점수, 합격 목표와 학습 시간을 계산합니다.', 'Calculate grades, exam scores, target marks, and study time.', '成績、試験の点数、目標点、学習時間を計算します。', 'Calcula calificaciones, puntajes de exámenes, metas y tiempo de estudio.', 'Calcule notas, pontos em provas, metas e tempo de estudo.', '计算成绩、考试分数、目标分数和学习时间。'),
    'pets': _locale_text('반려동물의 나이·사료비와 수족관 용량·환수량을 계산합니다.', 'Calculate pet feeding costs and aquarium capacity or water changes.', 'ペットの餌代や水槽の容量・換水量を計算します。', 'Calcula el gasto en alimento y la capacidad o recambio de un acuario.', 'Calcule gastos com ração e capacidade ou troca de água do aquário.', '计算宠物饲料费用、鱼缸容量与换水量。'),
    'sports': _locale_text('러닝·수영 페이스, 자전거 기어비와 근력 훈련 중량을 계산합니다.', 'Calculate running and swimming pace, bike gearing, and strength training loads.', 'ランニング・水泳のペース、自転車のギア比、筋力トレーニングの重量を計算します。', 'Calcula ritmos de carrera y natación, relaciones de marchas y cargas de fuerza.', 'Calcule ritmos de corrida e natação, relações de marcha e cargas de treino.', '计算跑步和游泳配速、自行车齿比及力量训练重量。'),
    'tax': _locale_text('세금과 사업 비용을 계산하고 마진, 판매가와 손익분기점을 비교합니다.', 'Calculate business costs, margins, selling prices, and break-even points.', '事業費、利益率、販売価格、損益分岐点を計算します。', 'Calcula costos, márgenes, precios de venta y puntos de equilibrio.', 'Calcule custos, margens, preços de venda e pontos de equilíbrio.', '计算经营成本、利润率、售价和盈亏平衡点。'),
    'finance': _locale_text('예·적금 이자, 대출 상환액, 복리와 투자 수익률을 계산합니다.', 'Calculate savings interest, loan repayments, compound growth, and investment returns.', '預貯金の利息、ローン返済、複利と投資利回りを計算します。', 'Calcula intereses de ahorro, cuotas de préstamos, interés compuesto y rendimiento de inversiones.', 'Calcule juros da poupança, parcelas de empréstimos, juros compostos e rentabilidade.', '计算存款利息、贷款还款额、复利和投资回报。'),
    'math': _locale_text('백분율과 평균을 계산하고 길이·무게·시간 등의 단위를 변환합니다.', 'Calculate percentages and averages or convert length, weight, time, and other units.', '割合や平均を求め、長さ・重さ・時間などの単位を換算します。', 'Calcula porcentajes y medias o convierte unidades de longitud, peso y tiempo.', 'Calcule porcentagens e médias ou converta unidades de comprimento, peso e tempo.', '计算百分比和平均值，换算长度、重量、时间等单位。'),
    'health-family': _locale_text('BMI와 운동에 필요한 페이스·심박수·칼로리를 계산합니다.', 'Estimate BMI, calories, pace, and other health and training figures.', 'BMI、カロリー、ペースなど健康や運動の目安を計算します。', 'Estima el IMC, las calorías, el ritmo y otras métricas de salud y entrenamiento.', 'Estime IMC, calorias, ritmo e outras medidas de saúde e exercício.', '估算 BMI、热量、配速等健康和运动数据。'),
    'daily-tools': _locale_text('상품 단가와 할인 조건을 비교하고, 더치페이와 생활비를 계산합니다.', 'Compare unit prices and discounts, split bills, and estimate living expenses.', '単価や割引を比較し、割り勘や生活費を計算します。', 'Compara precios y descuentos, divide cuentas y calcula gastos de vida.', 'Compare preços e descontos, divida contas e calcule despesas do dia a dia.', '比较单价和折扣，分摊账单并计算生活开支。'),
}

CATALOG_UI = {
    'download_image': _locale_text('PNG 이미지 저장', 'Download PNG', 'PNGを保存', 'Descargar PNG', 'Baixar PNG', '下载 PNG'),
    'start': _locale_text('시작', 'Start', '開始', 'Iniciar', 'Iniciar', '开始'),
    'clock_focus': _locale_text('집중', 'Focus', '集中', 'Concentración', 'Foco', '专注'),
    'clock_break': _locale_text('휴식', 'Break', '休憩', 'Descanso', 'Pausa', '休息'),
    'clock_pause': _locale_text('일시정지', 'Pause', '一時停止', 'Pausa', 'Pausar', '暂停'),
    'clock_resume': _locale_text('재개', 'Resume', '再開', 'Reanudar', 'Retomar', '继续'),
    'clock_finished': _locale_text('완료', 'Finished', '完了', 'Terminado', 'Concluído', '已完成'),
    'privacy': _locale_text('입력값은 이 브라우저에서만 계산합니다.', 'Your inputs are calculated in this browser.', '入力値はこのブラウザー内だけで処理されます。', 'Los datos se calculan en este navegador.', 'Os dados são processados neste navegador.', '输入数据仅在当前浏览器内计算。'),
    'scope': _locale_text('계산 기준', 'Calculation basis', '計算の前提', 'Criterios de cálculo', 'Critérios de cálculo', '计算依据'),
    'inputs': _locale_text('입력 항목은 {fields}입니다.', 'Enter {fields}.', '入力項目は{fields}です。', 'Introduce {fields}.', 'Informe {fields}.', '请输入{fields}。'),
    'invalid': _locale_text('입력 범위와 값의 조합을 확인해 주세요.', 'Check the input ranges and the combination of values.', '入力範囲と値の組み合わせを確認してください。', 'Comprueba los intervalos y la combinación de valores.', 'Confira as faixas e a combinação dos valores.', '请检查输入范围和值的组合。'),
}


def _load_catalog():
    directory = Path(__file__).resolve().parent
    sections = {number: (hub, asset) for start, end, hub, asset in SECTIONS
                for number in range(start, end + 1)}
    sections.update({number: (sections[number][0], 'finance') for number in (79, 80, 91, 92, 93, 94)})
    sections.update({number: (sections[number][0], 'home2') for number in (191, 193)})
    items = []
    for engine in dict.fromkeys(asset for _, asset in sections.values()):
        path = directory / f'calculator_catalog_{engine}.json'
        for spec in json.loads(path.read_text(encoding='utf-8')):
            number = spec['id']
            hub, asset = sections[number]
            if engine != asset:
                raise ValueError(f'Calculator {number} belongs to the {asset} engine')
            slug = spec['slug']
            locales = ('ko',) if number in KOREA_ONLY else ALL_LOCALES
            items.append({**spec, 'hub': hub, 'asset': asset, 'key': slug.replace('-', '_'),
                          'locales': locales, 'lastmod': CATALOG_500_LASTMOD if number >= 401 else CATALOG_LASTMOD,
                          'engine_script': f'js/calculator-{((number - 1) // 100 + 1) * 100}-{asset}.js'})
    ids = [item['id'] for item in items]
    slugs = [item['slug'] for item in items]
    if len(ids) != len(sections) or set(ids) != set(sections) or len(set(slugs)) != len(slugs):
        raise ValueError('Missing or duplicate catalog entry')
    return tuple(sorted(items, key=lambda item: item['id']))


CALCULATORS = _load_catalog()
CALCULATOR_BY_KEY = {item['key']: item for item in CALCULATORS}


def select_text(text, locale):
    if isinstance(text, dict):
        return text[locale]
    return text


def calculator_form(key, locale):
    spec = CALCULATOR_BY_KEY[key]

    def translated(entry):
        updated = {**entry, 'label': select_text(entry['label'], locale)}
        if isinstance(entry.get('value'), dict):
            updated['value'] = select_text(entry['value'], locale)
        if 'unit' in entry:
            updated['unit'] = select_text(entry['unit'], locale)
        if 'placeholder' in entry:
            updated['placeholder'] = select_text(entry['placeholder'], locale)
        if 'options' in entry:
            updated['options'] = [translated(choice) for choice in entry['options']]
        return updated

    return {
        **spec,
        'fields': [translated(field) for field in spec['fields']],
        'results': [translated(result) for result in spec['results']],
        'schedule': ({
            **spec['schedule'],
            'heading': select_text(spec['schedule']['heading'], locale),
            'columns': [select_text(label, locale) for label in spec['schedule']['columns']],
        } if 'schedule' in spec else None),
        'ui': {name: select_text(labels, locale) for name, labels in CATALOG_UI.items()},
        'note': select_text(spec['note'], locale),
        'sources': [
            {**source, 'label': select_text(source['label'], locale)}
            for source in spec.get('sources', [])
        ],
    }


def calculator_copy(key, locale):
    if key in CALCULATOR_BY_KEY:
        item = CALCULATOR_BY_KEY[key]
        title = item['title'][locale]
        description = item.get('description', item['note'])[locale]
        if len(description) < 30:
            fields = ' · '.join(field['label'][locale] for field in item['fields'][:2])
            description = f"{description} {CATALOG_UI['inputs'][locale].format(fields=fields)}"
            if len(description) < 30:
                description = f"{title} · {description}"
    else:
        hub = key.removeprefix('hub:')
        title, description = HUB_CATALOG_TITLES[hub][locale], HUB_CATALOG_DESCRIPTIONS[hub][locale]
    return {'title': f'{title} | AgeCalc', 'h1': title, 'description': description, 'intro': description}
