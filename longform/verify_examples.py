from mahjong.hand_calculating.hand import HandCalculator
from mahjong.hand_calculating.hand_config import HandConfig, OptionalRules
from mahjong.meld import Meld
from mahjong.tile import TilesConverter as T
from mahjong.constants import EAST, SOUTH
calc=HandCalculator()
def run(name, man='',pin='',sou='',honors='',win=None,melds=(),tsumo=False,riichi=False,player_wind=SOUTH):
    tiles=T.string_to_136_array(man=man,pin=pin,sou=sou,honors=honors)
    wt=T.string_to_136_array(**win)[0]
    ms=[]
    for kind,kw in melds:
        t=T.string_to_136_array(**kw); ms.append(Meld(meld_type=kind,tiles=t,opened=True))
    cfg=HandConfig(is_tsumo=tsumo,is_riichi=riichi,player_wind=player_wind,round_wind=EAST,
        options=OptionalRules(has_open_tanyao=True))
    r=calc.estimate_hand_value(tiles,wt,melds=ms or None,config=cfg)
    print(name, r.error or '', r.han,'翻',r.fu,'符', r.cost['main'], r.cost.get('additional'), [str(y) for y in (r.yaku or [])])
    for f in (r.fu_details or []): print('   ',f)
# hook / example A: riichi ron, closed 999m concealed triplet, kanchan wait 3p (2_4p)
run('A', man='123999', pin='243', sou='45666', win=dict(pin='3'), riichi=True)
# example B: 中中中 123m 456p 789s + 7m tanki tsumo
run('B', man='1237 7'.replace(' ',''), pin='456', sou='789', honors='777', win=dict(man='7'), tsumo=True)
# example C: pon 白, 111s, 999p, 12m+3m penchan ron, pair 55s
run('C', man='123', pin='999', sou='11155', honors='555', win=dict(man='3'), melds=[(Meld.PON,dict(honors='555'))])
# comparisons for 30 vs 40 fu
from mahjong.hand_calculating.scores import ScoresCalculator
sc=ScoresCalculator(); 
for han,fu in [(3,30),(3,40),(1,30),(1,40),(2,40),(1,50),(4,30),(4,40)]:
    print(han,fu, sc.calculate_scores(han,fu,HandConfig())['main'], sc.calculate_scores(han,fu,HandConfig(is_tsumo=True)))
# pinfu tsumo 20, chiitoi 25, open pinfu-shape ron 30
run('平和ツモ', man='234', pin='567', sou='23488', honors='', win=dict(sou='4'), tsumo=True)
run('平和ロン', man='234', pin='567', sou='23488', win=dict(sou='4'))
run('七対子', man='1199', pin='2255', sou='3377', honors='11'.replace('11','55'), win=dict(honors='5'))
run('喰い平和形', man='234', pin='567', sou='23488', honors='', win=dict(sou='4'), melds=[(Meld.CHI,dict(man='234'))])
