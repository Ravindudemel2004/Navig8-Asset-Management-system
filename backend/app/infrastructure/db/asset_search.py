"""Rank public catalogue matches across the asset name and supported work."""

import re

from sqlalchemy import Select, func, literal_column, or_
from sqlalchemy.dialects.postgresql import REGCONFIG, TSQUERY, TSVECTOR

from app.domain.asset_work import SUPPORTED_WORK
from app.infrastructure.db.models import AssetOrm


def match_assets(stmt: Select[AssetOrm], query: str, *, indexed: bool) -> Select[AssetOrm]:
    terms = list(dict.fromkeys(re.findall(r"[^\W_]+", query.lower())))
    if not terms:
        return stmt.where(AssetOrm.name.icontains(query, autoescape=True))

    exact_name = (func.lower(AssetOrm.name) == query.lower()).desc()
    if indexed:
        # Keep this expression identical to the GIN index in migration 0005.
        content = "assets.name || ' ' || coalesce(assets.attributes ->> 'supported_work', '')"
        document = literal_column(
            f"(to_tsvector('english'::regconfig, {content}) || "
            f"to_tsvector('simple'::regconfig, {content}))",
            type_=TSVECTOR(),
        )
        english = literal_column("'english'::regconfig", type_=REGCONFIG())
        simple = literal_column("'simple'::regconfig", type_=REGCONFIG())
        prefixes = " & ".join(f"{term}:*" for term in terms)
        search = (
            func.to_tsquery(english, prefixes)
            .op("||", return_type=TSQUERY())(func.to_tsquery(simple, prefixes))
            .self_group()
        )
        name_vector = (
            func.to_tsvector(english, AssetOrm.name)
            .op("||", return_type=TSVECTOR())(func.to_tsvector(simple, AssetOrm.name))
            .self_group()
        )
        return stmt.where(document.bool_op("@@")(search)).order_by(
            exact_name,
            name_vector.bool_op("@@")(search).desc(),
            func.ts_rank_cd(document, search).desc(),
        )

    work = AssetOrm.attributes[SUPPORTED_WORK].as_string()
    return stmt.where(
        *(
            or_(
                AssetOrm.name.icontains(term, autoescape=True),
                work.icontains(term, autoescape=True),
            )
            for term in terms
        )
    ).order_by(exact_name, AssetOrm.name.icontains(query, autoescape=True).desc())
