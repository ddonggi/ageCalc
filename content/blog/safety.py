"""HTML and URL policies for stored blog content."""

from urllib.parse import urlsplit

import nh3


_BODY_CLEANER = nh3.Cleaner(
    tags=set(
        "a article b blockquote br caption code dd div dl dt em figcaption figure "
        "h1 h2 h3 h4 h5 h6 header hr i img li ol p pre section span strong table "
        "tbody td th thead tr ul".split()
    ),
    attributes={
        "a": {"href", "title"},
        "img": {"src", "alt", "width", "height"},
        "td": {"rowspan", "colspan"},
        "th": {"rowspan", "colspan", "scope"},
    },
    tag_attribute_values={"a": {"target": {"_blank"}}, "img": {"loading": {"lazy"}}},
    allowed_classes={"figure": {"blog-inline-figure"}},
    url_schemes={"http", "https"},
    link_rel="noopener noreferrer nofollow",
)


def clean_blog_body(value: str | None) -> str:
    return _BODY_CLEANER.clean(value or "")


def is_web_source(value: str | None) -> bool:
    if not value:
        return False
    try:
        parsed = urlsplit(value)
        return parsed.scheme in {"http", "https"} and bool(parsed.hostname)
    except ValueError:
        return False
