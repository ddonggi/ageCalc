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
)
KOREA_ONLY = frozenset((1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 21, 22, 28, 32,
                       33, 34, 35, 36, 37, 38, 40, 59, 79, 80, 91, 92, 93, 94,
                       111, 112, 116, 117, 118, 120, 121, 122, 128, 130,
                       131, 132, 133, 136, 140, 141, 144, 147, 191, 193))
CATALOG_LASTMOD = '2026-12-01'
NEW_HUB_TITLES = {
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
}
NEW_HUB_DESCRIPTIONS = {
    'pay-work': _locale_text('급여와 수당, 근속연수와 휴가를 확인합니다.', 'Calculate pay, allowances, and length of service.', '給与や手当、勤続期間を計算します。', 'Calcula el salario, los complementos y la antigüedad.', 'Calcule salário, adicionais e tempo de serviço.', '计算工资、津贴和工龄。'),
    'housing': _locale_text('면적을 환산하고 부동산 거래비용과 임대 수익률을 계산합니다.', 'Convert floor area and estimate rental returns.', '面積を換算し、賃貸利回りを計算します。', 'Convierte superficies y estima el rendimiento del alquiler.', 'Converta áreas e estime o rendimento do aluguel.', '换算建筑面积并估算租赁收益率。'),
    'transport': _locale_text('차량 연비, 주유비, 충전 비용과 여행 경비를 계산합니다.', 'Calculate fuel economy, charging costs, and travel expenses.', '燃費、充電費用、旅行予算を計算します。', 'Calcula el consumo, el costo de carga y los gastos de viaje.', 'Calcule consumo, recarga e despesas de viagem.', '计算油耗、充电费用和旅行预算。'),
    'digital': _locale_text('콘텐츠 수익, 다운로드 시간, 영상 용량과 화면 비율을 계산합니다.', 'Estimate content revenue, download time, video size, and screen ratios.', 'コンテンツ収益、ダウンロード時間、動画容量、画面比率を計算します。', 'Estima ingresos, tiempo de descarga, tamaño de video y proporciones de pantalla.', 'Estime receita, tempo de download, tamanho de vídeo e proporções de tela.', '估算内容收益、下载时间、视频大小和屏幕比例。'),
    'construction': _locale_text('페인트, 벽지, 타일과 바닥재 수량을 계산하고 공간 치수를 확인합니다.', 'Estimate paint, wallpaper, tile and flooring quantities and check room dimensions.', '塗料・壁紙・タイル・床材の必要量や部屋の寸法を計算します。', 'Estima pintura, papel pintado, azulejos, suelos y dimensiones de habitaciones.', 'Estime tinta, papel de parede, azulejos, pisos e medidas de ambientes.', '估算油漆、墙纸、瓷砖和地板材料用量，并计算空间尺寸。'),
    'statistics': _locale_text('표본 크기, 신뢰구간, 상관관계와 확률을 계산합니다.', 'Calculate sample size, confidence intervals, correlations and probabilities.', '標本サイズ、信頼区間、相関、確率を計算します。', 'Calcula el tamaño muestral, intervalos de confianza, correlaciones y probabilidades.', 'Calcule tamanho de amostra, intervalos de confiança, correlações e probabilidades.', '计算样本量、置信区间、相关系数与概率。'),
    'physics': _locale_text('힘과 에너지, 가속도, 압력 등 역학 공식을 입력값으로 확인합니다.', 'Explore force, energy, acceleration and pressure with mechanics formulas.', '力、エネルギー、加速度、圧力などの力学を計算します。', 'Explora fuerza, energía, aceleración y presión con fórmulas de mecánica.', 'Explore força, energia, aceleração e pressão com fórmulas de mecânica.', '通过力学公式计算力、能量、加速度和压力。'),
    'energy': _locale_text('전기저항, 전압과 역률을 계산하고 태양광과 배터리 용량을 추정합니다.', 'Calculate resistance, voltage and power factor, and estimate solar and battery figures.', '抵抗・電圧・力率を計算し、太陽光発電や電池の容量を見積もります。', 'Calcula resistencia, voltaje y factor de potencia, y estima energía solar y baterías.', 'Calcule resistência, tensão e fator de potência e estime energia solar e baterias.', '计算电阻、电压和功率因数，并估算太阳能与电池容量。'),
    'photo-video': _locale_text('렌즈 화각과 노출, 영상 프레임, 인쇄 크기와 색상 대비를 계산합니다.', 'Calculate lens angle, exposure, video frames, print size and color contrast.', '画角、露出、映像フレーム、印刷寸法、色のコントラストを計算します。', 'Calcula ángulo de visión, exposición, fotogramas, tamaño impreso y contraste.', 'Calcule ângulo de visão, exposição, quadros de vídeo, impressão e contraste.', '计算镜头视角、曝光、视频帧、打印尺寸与色彩对比度。'),
    'cooking': _locale_text('반죽과 커피의 배합 비율, 소금 농도와 요리 원가를 계산합니다.', 'Calculate dough and coffee ratios, salt concentration and recipe costs.', '生地やコーヒーの比率、塩分濃度、レシピ原価を計算します。', 'Calcula proporciones de masa y café, concentración de sal y costos de recetas.', 'Calcule proporções de massa e café, concentração de sal e custos de receitas.', '计算面团与咖啡配比、盐浓度和菜谱成本。'),
    'logistics': _locale_text('상자와 팔레트 적재량, 재고 기준과 운송비를 계산합니다.', 'Calculate carton volume, pallet capacity, inventory targets and freight costs.', '箱・パレットの積載量、在庫基準、運賃を計算します。', 'Calcula volumen de cajas, capacidad de palés, inventario y costos de transporte.', 'Calcule volume de caixas, capacidade de paletes, estoque e frete.', '计算纸箱体积、托盘容量、库存指标和运输成本。'),
    'productivity': _locale_text('업무 시간과 회의 비용, 프로젝트 일정과 진행률을 계산합니다.', 'Calculate work allocation, meeting costs, project dates and progress.', '作業時間配分、会議コスト、完了予定日、進捗率を計算します。', 'Calcula horas de trabajo, costo de reuniones, fechas y avance de proyectos.', 'Calcule distribuição de tempo, custo de reuniões, prazos e progresso.', '计算工作时间分配、会议成本、项目日期和进度。'),
}


HUB_CATALOG_TITLES = {
    **NEW_HUB_TITLES,
    'education': _locale_text('교육·시험', 'Education & exams', '教育・試験', 'Educación y exámenes', 'Educação e provas', '教育与考试'),
    'pets': _locale_text('반려동물', 'Pets', 'ペット', 'Mascotas', 'Animais de estimação', '宠物'),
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
    'pets': _locale_text('강아지와 고양이의 나이와 기념일, 사료 급여량과 체중을 계산합니다.', 'Calculate feeding amounts and target weight for dogs and cats.', '犬や猫の給餌量と目標体重を計算します。', 'Calcula las raciones y el peso objetivo de perros y gatos.', 'Calcule porções de ração e peso-alvo de cães e gatos.', '计算猫狗建议的喂食量和目标体重。'),
    'sports': _locale_text('러닝·수영 페이스, 자전거 기어비와 근력 훈련 중량을 계산합니다.', 'Calculate running and swimming pace, bike gearing, and strength training loads.', 'ランニング・水泳のペース、自転車のギア比、筋力トレーニングの重量を計算します。', 'Calcula ritmos de carrera y natación, relaciones de marchas y cargas de fuerza.', 'Calcule ritmos de corrida e natação, relações de marcha e cargas de treino.', '计算跑步和游泳配速、自行车齿比及力量训练重量。'),
    'tax': _locale_text('세금과 사업 비용을 계산하고 마진, 판매가와 손익분기점을 비교합니다.', 'Calculate business costs, margins, selling prices, and break-even points.', '事業費、利益率、販売価格、損益分岐点を計算します。', 'Calcula costos, márgenes, precios de venta y puntos de equilibrio.', 'Calcule custos, margens, preços de venda e pontos de equilíbrio.', '计算经营成本、利润率、售价和盈亏平衡点。'),
    'finance': _locale_text('예·적금 이자, 대출 상환액, 복리와 투자 수익률을 계산합니다.', 'Calculate savings interest, loan repayments, compound growth, and investment returns.', '預貯金の利息、ローン返済、複利と投資利回りを計算します。', 'Calcula intereses de ahorro, cuotas de préstamos, interés compuesto y rendimiento de inversiones.', 'Calcule juros da poupança, parcelas de empréstimos, juros compostos e rentabilidade.', '计算存款利息、贷款还款额、复利和投资回报。'),
    'math': _locale_text('백분율과 평균을 계산하고 길이·무게·시간 등의 단위를 변환합니다.', 'Calculate percentages and averages or convert length, weight, time, and other units.', '割合や平均を求め、長さ・重さ・時間などの単位を換算します。', 'Calcula porcentajes y medias o convierte unidades de longitud, peso y tiempo.', 'Calcule porcentagens e médias ou converta unidades de comprimento, peso e tempo.', '计算百分比和平均值，换算长度、重量、时间等单位。'),
    'health-family': _locale_text('BMI와 운동에 필요한 페이스·심박수·칼로리를 계산합니다.', 'Estimate BMI, calories, pace, and other health and training figures.', 'BMI、カロリー、ペースなど健康や運動の目安を計算します。', 'Estima el IMC, las calorías, el ritmo y otras métricas de salud y entrenamiento.', 'Estime IMC, calorias, ritmo e outras medidas de saúde e exercício.', '估算 BMI、热量、配速等健康和运动数据。'),
    'daily-tools': _locale_text('상품 단가와 할인 조건을 비교하고, 더치페이와 생활비를 계산합니다.', 'Compare unit prices and discounts, split bills, and estimate living expenses.', '単価や割引を比較し、割り勘や生活費を計算します。', 'Compara precios y descuentos, divide cuentas y calcula gastos de vida.', 'Compare preços e descontos, divida contas e calcule despesas do dia a dia.', '比较单价和折扣，分摊账单并计算生活开支。'),
}

CATALOG_UI = {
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
                          'locales': locales, 'engine_script': f'js/calculator-{((number - 1) // 100 + 1) * 100}-{asset}.js'})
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
