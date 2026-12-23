"""Small SSR localization layer built on the existing public page registry."""
from functools import lru_cache
import json
from pathlib import Path
import re

from datetime import date

from flask import g, make_response, redirect, render_template, request

from content.calculator_catalog import CALCULATOR_BY_KEY, HUB_CATALOG_TITLES, calculator_copy, calculator_form
from content.hub_pages import HEADER_HUBS, HUB_PAGE_BY_KEY, NAVIGATION_HUBS
from content.locale_config import LOCALE_CONFIG, LOCALE_FEATURES, locale_path
from content.page_registry import FINANCE_CALCULATOR_KEYS, PRIVACY_NO_THIRD_PARTY_PATHS, PUBLIC_PAGE_REGISTRY
from content.regional_pages import REGIONAL_COPY, regional_copy
from content.photo_lifestyle_copy import COPY as LIFESTYLE_COPY
from content.photo_wellness_copy import COPY as WELLNESS_COPY
from models.regional_calculators import calculate as calculate_regional

TRANSLATION_ROOT = Path(__file__).resolve().parent.parent / 'translations'
PAGE_BY_KEY = {page['key']: page for page in PUBLIC_PAGE_REGISTRY}
PHOTO_PAGE_COPY = {**WELLNESS_COPY, **LIFESTYLE_COPY}
CATALOG_HUB_KEYS = {f'hub:{key}' for key in HUB_CATALOG_TITLES}


@lru_cache(maxsize=None)
def catalog(locale):
    if locale not in LOCALE_CONFIG:
        raise ValueError('Unsupported locale')
    return json.loads((TRANSLATION_ROOT / f'{locale}.json').read_text(encoding='utf-8'))


def supported_locales(page):
    return tuple(page.get('supported_locales', ('ko',)))


def has_page_copy(page_key, locale):
    if page_key in CALCULATOR_BY_KEY:
        return locale in CALCULATOR_BY_KEY[page_key]['locales']
    return (page_key in CATALOG_HUB_KEYS or (page_key, locale) in REGIONAL_COPY or (page_key, locale) in PHOTO_PAGE_COPY
            or page_key in catalog(locale)['pages'])


def page_copy(page_key, locale):
    if page_key in CALCULATOR_BY_KEY or page_key in CATALOG_HUB_KEYS:
        return calculator_copy(page_key, locale)
    if (page_key, locale) in PHOTO_PAGE_COPY:
        return PHOTO_PAGE_COPY[page_key, locale]
    if (page_key, locale) in REGIONAL_COPY:
        return regional_copy(page_key, locale)
    return catalog(locale)['pages'][page_key]


def localized_url(page_key, locale):
    page = PAGE_BY_KEY[page_key]
    if locale not in supported_locales(page):
        raise ValueError(f'{page_key} does not support {locale}')
    if locale == 'ko':
        return page['path']
    return locale_path(locale, page['localization']['slug'])


def language_links(page, base_url):
    if not page or len(supported_locales(page)) < 2:
        return []
    return [
        {'locale': code, 'hreflang': LOCALE_CONFIG[code]['hreflang'],
         'name': LOCALE_CONFIG[code]['name'], 'path': localized_url(page['key'], code),
         'url': base_url + localized_url(page['key'], code)}
        for code in supported_locales(page)
    ]


def navigation_language_links(page):
    """Site navigation may use a fallback; SEO alternates never do."""
    links = []
    for code, config in LOCALE_CONFIG.items():
        equivalent = page is not None and code in supported_locales(page)
        target = page if equivalent else next(
            (candidate for candidate in (PAGE_BY_KEY['age'], *PUBLIC_PAGE_REGISTRY)
             if code in supported_locales(candidate) and candidate.get('localization')), None)
        if target is None:
            continue
        path = localized_url(target['key'], code)
        if code == 'ko' and not equivalent:
            path = '/'
        links.append({'locale': code, 'hreflang': config['hreflang'],
                      'name': config['name'], 'path': path,
                      'fallback': not equivalent and code != 'ko'})
    return links


def i18n_context(page, base_url):
    locale = getattr(g, 'locale_code', 'ko')
    return {
        'locale_code': locale,
        'locale_config': LOCALE_CONFIG[locale],
        'features': {**LOCALE_FEATURES[locale], **((page or {}).get('locale_features', {}).get(locale, {}))},
        'language_links': language_links(page, base_url),
        'navigation_language_links': navigation_language_links(page),
        'language_label': catalog(locale)['common']['language'],
        'language_fallback_notice': catalog(locale)['common']['language_fallback_notice'],
    }


def localized_sitemap_entries(pages):
    """Expand only entries that the existing sitemap policy already allows."""
    for page in pages:
        for locale in supported_locales(page):
            if locale == 'ko':
                yield page
            else:
                yield {**page, 'path': localized_url(page['key'], locale),
                       'lastmod': (page.get('localization') or {}).get('lastmod', '2026-09-09')}


def _leaf_strings(value, path=''):
    if isinstance(value, dict):
        for key, item in value.items():
            yield from _leaf_strings(item, f'{path}.{key}')
    elif isinstance(value, (list, tuple)):
        for index, item in enumerate(value):
            yield from _leaf_strings(item, f'{path}[{index}]')
    elif isinstance(value, str):
        yield path, value
    else:
        raise ValueError(f'Invalid translation at {path}')


def _validate_editorial_sections(sections, locale):
    """Static prose has a repeated schema, not a translated array index contract."""
    def invalid(path):
        raise ValueError(f'Invalid translation: {locale}.sections{path}')

    def validate_text(value, path):
        # Templates render this prose directly; interpolation is not supported.
        if not isinstance(value, str) or not value.strip() or re.search(r'\{\w+\}', value):
            invalid(path)

    if not isinstance(sections, list) or not sections:
        invalid('')
    for index, section in enumerate(sections):
        path = f'[{index}]'
        if not isinstance(section, dict) or section.keys() != {'heading', 'paragraphs'}:
            invalid(path)
        validate_text(section['heading'], f'{path}.heading')
        paragraphs = section['paragraphs']
        if not isinstance(paragraphs, list) or not paragraphs:
            invalid(f'{path}.paragraphs')
        for paragraph_index, paragraph in enumerate(paragraphs):
            validate_text(paragraph, f'{path}.paragraphs[{paragraph_index}]')


def validate_translations():
    """Fail publication on incomplete catalogs, placeholders or URL collisions."""
    def validate_section(actual_section, reference_section, locale):
        if ('sections' in actual_section) != ('sections' in reference_section):
            raise ValueError(f'Translation keys differ: {locale}')
        if 'sections' in actual_section:
            _validate_editorial_sections(actual_section['sections'], locale)
            # Keep the strict translation contract for UI keys, FAQ and all
            # other fields; only editorial section/paragraph counts may vary.
            actual_section = {key: value for key, value in actual_section.items() if key != 'sections'}
            reference_section = {key: value for key, value in reference_section.items() if key != 'sections'}
        baseline = dict(_leaf_strings(reference_section))
        actual = dict(_leaf_strings(actual_section))
        if actual.keys() != baseline.keys():
            raise ValueError(f'Translation keys differ: {locale}')
        for key, value in actual.items():
            blank_allowed = key == '.duration_separator'
            if (not blank_allowed and not value.strip()) or set(re.findall(r'\{\w+\}', value)) != set(re.findall(r'\{\w+\}', baseline[key])):
                raise ValueError(f'Invalid translation: {locale}{key}')

    from content.related_tools import validate_related_copy

    paths = set()
    for page in PUBLIC_PAGE_REGISTRY:
        if not set(supported_locales(page)).issubset(LOCALE_CONFIG):
            raise ValueError(f'Unsupported page locale: {page["key"]}')
    for locale in LOCALE_CONFIG:
        validate_related_copy(locale, catalog(locale).get("related_tools"))
        if locale != 'ko' or catalog(locale)['pages']:
            validate_section(catalog(locale)['common'], catalog('en')['common'], locale)
        for page in PUBLIC_PAGE_REGISTRY:
            if locale not in supported_locales(page):
                continue
            path = localized_url(page['key'], locale)
            if path in paths:
                raise ValueError(f'Duplicate locale URL: {path}')
            paths.add(path)
            if locale != 'ko' or (page.get('localization') or {}).get('register_ko'):
                if not has_page_copy(page['key'], locale):
                    raise ValueError(f'Missing page translation: {locale}/{page["key"]}')
                # Compare only real language equivalents; a culture-specific page
                # need not exist in English or in every other foreign catalog.
                reference_locale = next(
                    code for code in supported_locales(page)
                    if has_page_copy(page['key'], code)
                )
                actual = page_copy(page['key'], locale)
                baseline = page_copy(page['key'], reference_locale)
                if (page['key'], locale) in WELLNESS_COPY:
                    variable = {'notes', 'sources', 'categories'}
                    for key in variable.intersection(actual):
                        if not actual[key] or not all(value.strip() for _, value in _leaf_strings(actual[key])):
                            raise ValueError(f'Invalid translation: {locale}/{page["key"]}/{key}')
                    actual = {key: value for key, value in actual.items() if key not in variable}
                    baseline = {key: value for key, value in baseline.items() if key not in variable}
                validate_section(actual, baseline, locale)


def _regional_display(page_key, locale, result):
    def format_date(value):
        try:
            parsed = date.fromisoformat(value)
        except (TypeError, ValueError):
            return value
        if page_key == 'school_year':
            return f'{parsed.year}年{parsed.month}月'
        if locale == 'ko':
            human = f'{parsed.year}년 {parsed.month}월 {parsed.day}일'
        elif locale == 'ja':
            human = f'{parsed.year}年{parsed.month}月{parsed.day}日'
        elif locale == 'pt-BR':
            human = parsed.strftime('%d/%m/%Y')
        else:
            month = ('January', 'February', 'March', 'April', 'May', 'June',
                     'July', 'August', 'September', 'October', 'November', 'December')[parsed.month - 1]
            human = f'{month} {parsed.day}, {parsed.year}'
        return f'{human} ({value})'

    rows = []
    for key, value in result.get('rows', []):
        rows.append((key, page_copy(page_key, locale)['labels'].get(value, format_date(value))))
    table = []
    for row in result.get('table', []):
        table.append((row[0], format_date(row[1]) if row[1] else '',
                      page_copy(page_key, locale)['labels'].get(row[2], row[2])))
    return {**result, 'rows': rows, 'table': table}


def register_localized_routes(app, base_url):
    validate_translations()

    def render_localized(page_key, locale):
        page = PAGE_BY_KEY[page_key]
        g.locale_code = locale
        g.localized_page = page
        canonical_path = localized_url(page_key, locale)
        g.page_canonical_url = base_url + canonical_path
        private_input_page = canonical_path in PRIVACY_NO_THIRD_PARTY_PATHS
        if request.query_string and (page_key in FINANCE_CALCULATOR_KEYS
                                     or page_key == 'time_duration_calculator'
                                     or (page_key, locale) in PHOTO_PAGE_COPY
                                     or page_key in CALCULATOR_BY_KEY):
            g.result_query_noindex = True
            g.private_result_query = True
        resources = catalog(locale)
        copy = page_copy(page_key, locale)
        ui = {**resources['common'], **copy.get('ui', {})}
        if locale == 'ko' and page_key == 'date_add_subtract':
            ui.update(resources['weekday_shift_ui'])
        nav = []
        for candidate in PUBLIC_PAGE_REGISTRY:
            if locale not in supported_locales(candidate) or not candidate.get('localization'):
                continue
            translated = has_page_copy(candidate['key'], locale)
            label = page_copy(candidate['key'], locale)['h1'] if translated else candidate['title']
            nav.append({'key': candidate['key'], 'url': localized_url(candidate['key'], locale), 'label': label})
        available = {item['key']: item for item in nav}
        category_keys = [f"hub:{hub['key']}" for hub in NAVIGATION_HUBS]
        global_categories = [available[key] for key in category_keys if key in available]
        header_keys = {f"hub:{hub['key']}" for hub in HEADER_HUBS}
        header_categories = [tool for tool in global_categories if tool['key'] in header_keys]
        category_tools = []
        if page_key.startswith('hub:'):
            if page_key == 'hub:new-calculators':
                keys = category_keys
            else:
                keys = [link['endpoint'] for link in HUB_PAGE_BY_KEY[page['hub']]['tool_links']]
                if page['hub'] == 'education':
                    keys.append('school_year')
            category_tools = [
                {**available[key], 'summary': page_copy(key, locale)['description']}
                for key in keys if key in available
            ]
        nav = [tool for tool in nav if not tool['key'].startswith('hub:') and tool['key'] not in CALCULATOR_BY_KEY]
        # Reverse links also surface relevant localized tools when a domestic tool
        # in the original recommendation list is unavailable in this language.
        related_keys = dict.fromkeys((*page['related_endpoints'], *(
            key for key in available if not key.startswith('hub:') and page_key in PAGE_BY_KEY[key]['related_endpoints']
        )))
        related_tools = [available[key] for key in related_keys if key in available and key != page_key][:3]
        if not related_tools and page_key in CALCULATOR_BY_KEY:
            hub_tools = HUB_PAGE_BY_KEY[page['hub']]['tool_links']
            related_tools = [
                available[link['endpoint']]
                for link in hub_tools if link['endpoint'] in available and link['endpoint'] != page_key
            ][:3]
        home_key = 'age' if locale in supported_locales(PAGE_BY_KEY['age']) else page_key
        breadcrumb_items = [
            {'label': f"AgeCalc ({resources['common']['korean_only']})", 'url': base_url + '/'},
            {'label': copy['h1'], 'url': g.page_canonical_url},
        ]
        category = available.get(f"hub:{page['hub']}")
        if page_key in CALCULATOR_BY_KEY and category:
            breadcrumb_items.insert(1, {'label': category['label'], 'url': base_url + category['url']})
        schema = [
            {'@context': 'https://schema.org', '@type': 'WebPage', 'name': copy['h1'],
             'description': copy['description'], 'url': g.page_canonical_url, 'inLanguage': locale},
            {'@context': 'https://schema.org', '@type': 'BreadcrumbList',
             'itemListElement': [{'@type': 'ListItem', 'position': index, 'name': item['label'], 'item': item['url']}
                                for index, item in enumerate(breadcrumb_items, 1)]},
        ]
        if page_key == 'age' or (page_key, locale) in REGIONAL_COPY:
            schema += [
                {'@context': 'https://schema.org', '@type': 'SoftwareApplication', 'name': copy['h1'],
                 'description': copy['description'], 'url': g.page_canonical_url, 'inLanguage': locale,
                 'applicationCategory': 'UtilitiesApplication', 'operatingSystem': 'Web',
                 'author': {'@type': 'Organization', 'name': 'AgeCalc'}},
                {'@context': 'https://schema.org', '@type': 'FAQPage', 'inLanguage': locale,
                 'mainEntity': [{'@type': 'Question', 'name': f['question'],
                                 'acceptedAnswer': {'@type': 'Answer', 'text': f['answer']}} for f in copy['faq']]},
            ]
        if locale == 'ko':
            schema = [item for item in schema if item['@type'] != 'BreadcrumbList']
        result = None
        error = None
        status = 200
        form_values = request.form.to_dict(flat=True) if request.method == 'POST' else {}
        if request.method == 'POST' and (page_key, locale) in REGIONAL_COPY:
            try:
                result = _regional_display(page_key, locale, calculate_regional(page_key, form_values, locale))
            except ValueError as exc:
                error_key = str(exc)
                error = copy['errors'].get(error_key, copy['errors']['invalid_parameters'])
                status = 400
        response = make_response(render_template(
            page['localization']['template'], copy=copy, ui=ui, common_ui=resources['common'],
            finance_nav=[available[key] for key in FINANCE_CALCULATOR_KEYS if key in available],
            category_tools=category_tools, header_categories=header_categories, global_categories=global_categories, global_nav=nav, related_tools=related_tools, global_schema=schema, page_key=page_key,
            global_breadcrumbs=breadcrumb_items,
            global_home=localized_url(home_key, locale),
            private_input_page=private_input_page,
            calculator_config={'kind': page_key, 'locale': LOCALE_CONFIG[locale]['intl'], 'ui': ui},
            result=result, calculator_error=error, form_values=form_values,
            today_iso=date.today().isoformat(),
            catalog_form=calculator_form(page_key, locale) if page_key in CALCULATOR_BY_KEY else None,
        ), status)
        if private_input_page:
            response.headers['Referrer-Policy'] = 'no-referrer'
        if request.method == 'POST':
            response.headers['Cache-Control'] = 'no-store'
            response.headers['X-Robots-Tag'] = 'noindex, follow'
        return response

    def normalize_localized(page_key, locale):
        # A language link always points at the public document, never a result.
        return redirect(localized_url(page_key, locale), code=301)

    for page in PUBLIC_PAGE_REGISTRY:
        for locale in supported_locales(page):
            if locale == 'ko' and not (page.get('localization') or {}).get('register_ko'):
                continue
            path = localized_url(page['key'], locale)
            defaults = {'page_key': page['key'], 'locale': locale}
            endpoint = page['endpoint'] if locale == 'ko' else f'i18n_{locale}_{page["key"]}'
            methods = ('GET', 'POST') if (page['key'], locale) in REGIONAL_COPY else ('GET',)
            app.add_url_rule(path, endpoint=endpoint, view_func=render_localized, defaults=defaults, methods=methods)
            if not path.endswith('/'):
                app.add_url_rule(path + '/', endpoint=f'i18n_slash_{locale}_{page["key"]}', view_func=normalize_localized, defaults=defaults)
