"""シフト自動生成の窓口。"""

from django.db import transaction

from .models import ShiftPlan
from .shift_generation.client import generate_with_optimizer_api
from .shift_generation.context import load_generation_context
from .shift_generation.persistence import persist_generated_shift
from .shift_generation.persistence import (
    save_generated_shift_results as save_generated_shift_results,
)
from .shift_generation.types import GenerationContext, ShiftGenerationResult
from .shift_generation.types import ShiftGenerationError as ShiftGenerationError


def generate_shift_from_context(
    context: GenerationContext,
) -> ShiftGenerationResult:
    """構築済みコンテキストを使い、DBトランザクション外で生成する。"""

    return generate_with_optimizer_api(context)


def generate_shift(shift_plan: ShiftPlan) -> ShiftGenerationResult:
    """シフト表1か月分の勤務を自動生成し、結果をメモリ上で返す。"""

    return generate_shift_from_context(load_generation_context(shift_plan))


def generate_and_save_shift(shift_plan: ShiftPlan) -> ShiftGenerationResult:
    """生成結果を ShiftResult へ保存し、ShiftPlan.status を GENERATED へ更新する。"""

    # 外部APIの応答待ち中はDBトランザクションを保持しない。
    result = generate_shift(shift_plan)
    with transaction.atomic():
        persist_generated_shift(shift_plan, result)
    return result
