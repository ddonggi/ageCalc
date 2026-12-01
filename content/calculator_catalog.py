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
)
KOREA_ONLY = frozenset((1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 21, 22, 28, 32,
                       33, 34, 35, 36, 37, 38, 40, 59, 79, 80, 91, 92, 93, 94))
CATALOG_LASTMOD = '2026-12-01'
NEW_HUB_TITLES = {
    'pay-work': _locale_text('직장·급여', 'Work & pay', '仕事・給与', 'Trabajo y salario', 'Trabalho e salário', '工作与工资'),
    'housing': _locale_text('부동산·주거', 'Housing', '住宅・不動産', 'Vivienda', 'Imóveis e moradia', '住房与房产'),
    'transport': _locale_text('교통·여행', 'Travel & transport', '交通・旅行', 'Viajes y transporte', 'Viagens e transporte', '交通与旅行'),
    'digital': _locale_text('디지털', 'Digital tools', 'デジタル', 'Herramientas digitales', 'Ferramentas digitais', '数字工具'),
}
NEW_HUB_DESCRIPTIONS = {
    'pay-work': _locale_text('급여와 수당, 근속연수와 휴가를 확인합니다.', 'Calculate pay, allowances, and length of service.', '給与や手当、勤続期間を計算します。', 'Calcula el salario, los complementos y la antigüedad.', 'Calcule salário, adicionais e tempo de serviço.', '计算工资、津贴和工龄。'),
    'housing': _locale_text('면적을 환산하고 부동산 거래비용과 임대 수익률을 계산합니다.', 'Convert floor area and estimate rental returns.', '面積を換算し、賃貸利回りを計算します。', 'Convierte superficies y estima el rendimiento del alquiler.', 'Converta áreas e estime o rendimento do aluguel.', '换算建筑面积并估算租赁收益率。'),
    'transport': _locale_text('차량 연비, 주유비, 충전 비용과 여행 경비를 계산합니다.', 'Calculate fuel economy, charging costs, and travel expenses.', '燃費、充電費用、旅行予算を計算します。', 'Calcula el consumo, el costo de carga y los gastos de viaje.', 'Calcule consumo, recarga e despesas de viagem.', '计算油耗、充电费用和旅行预算。'),
    'digital': _locale_text('콘텐츠 수익, 다운로드 시간, 영상 용량과 화면 비율을 계산합니다.', 'Estimate content revenue, download time, video size, and screen ratios.', 'コンテンツ収益、ダウンロード時間、動画容量、画面比率を計算します。', 'Estima ingresos, tiempo de descarga, tamaño de video y proporciones de pantalla.', 'Estime receita, tempo de download, tamanho de vídeo e proporções de tela.', '估算内容收益、下载时间、视频大小和屏幕比例。'),
}


HUB_CATALOG_TITLES = {
    **NEW_HUB_TITLES,
    'finance': _locale_text('금융·투자', 'Finance & investing', '金融・投資', 'Finanzas e inversión', 'Finanças e investimentos', '金融与投资'),
    'math': _locale_text('수학·단위 변환', 'Math & conversions', '数学・単位換算', 'Matemáticas y conversiones', 'Matemática e conversões', '数学与单位换算'),
    'health-family': _locale_text('건강·운동', 'Health & fitness', '健康・運動', 'Salud y ejercicio', 'Saúde e exercício', '健康与运动'),
    'daily-tools': _locale_text('쇼핑·생활비', 'Shopping & expenses', '買い物・生活費', 'Compras y gastos', 'Compras e despesas', '购物与生活开支'),
}
HUB_CATALOG_DESCRIPTIONS = {
    **NEW_HUB_DESCRIPTIONS,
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
    items = []
    for engine in ('work', 'finance', 'dates', 'everyday'):
        path = directory / f'calculator_catalog_{engine}.json'
        for spec in json.loads(path.read_text(encoding='utf-8')):
            number = spec['id']
            hub, asset = sections[number]
            if number in (79, 80, 91, 92, 93, 94):
                asset = 'finance'
            if engine != asset:
                raise ValueError(f'Calculator {number} belongs to the {asset} engine')
            slug = spec['slug']
            locales = ('ko',) if number in KOREA_ONLY else ALL_LOCALES
            items.append({**spec, 'hub': hub, 'asset': asset, 'key': slug.replace('-', '_'),
                          'locales': locales})
    ids = [item['id'] for item in items]
    slugs = [item['slug'] for item in items]
    if len(ids) != 100 or set(ids) != set(sections) or len(set(slugs)) != len(slugs):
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
