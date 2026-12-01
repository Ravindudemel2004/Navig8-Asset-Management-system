"""Rank public catalogue matches across the asset name and supported work."""

import re

from sqlalchemy import Select, and_, func, literal_column, or_
from sqlalchemy.dialects.postgresql import TSVECTOR

from app.domain.asset_work import SUPPORTED_WORK
from app.infrastructure.db.models import AssetOrm


def match_assets(stmt: Select[AssetOrm], query: str, *, indexed: bool) -> Select[AssetOrm]:
    terms = list(dict.fromkeys(re.findall(r"[^\W_]+", query.lower())))
    if not terms:
        return stmt.where(AssetOrm.name.icontains(query, autoescape=True))

    exact_name = (func.lower(AssetOrm.name) == query.lower()).desc()
    if indexed:
        # Keep the document expression identical to the GIN index in migration 0003.
        document = literal_column(
            "to_tsvector('english'::regconfig, "
            "assets.name || ' ' || coalesce(assets.attributes ->> 'supported_work', ''))",
            type_=TSVECTOR(),
        )
        search = func.to_tsquery(
            literal_column("'english'::regconfig"), " & ".join(f"{term}:*" for term in terms)
        )
        name_vector = func.to_tsvector(literal_column("'english'::regconfig"), AssetOrm.name)
        match = or_(
            document.bool_op("@@")(search),
            and_(func.numnode(search) == 0, AssetOrm.name.icontains(query, autoescape=True)),
        )
        return stmt.where(match).order_by(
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
