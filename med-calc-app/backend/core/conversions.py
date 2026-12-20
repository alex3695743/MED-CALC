from decimal import Decimal, localcontext


def creatinine_to_mg_dl(value: float) -> float:
    # NIDDK: µmol/L ÷ 88,4, sin redondear a un número fijo de decimales.
    # Decimal evita falsos avisos en límites exactos como 17,68 µmol/L = 0,2 mg/dL.
    with localcontext() as context:
        context.prec = 34
        return float(Decimal(str(value)) / Decimal('88.4'))


def cholesterol_to_mmol_l(value):
    return value / 38.67


def hba1c_to_mmol_mol(percent):
    return (percent - 2.152) / 0.09148
