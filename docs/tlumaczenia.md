# Tłumaczenia – terminy do sprawdzenia przez native speakera

Pliki: `messages/{pl,en,uk,de,fr,it,sv,da,nb,fi}.json`. Test `npm test` pilnuje, żeby wszystkie
języki miały te same klucze i zmienne. Poniżej terminy, przy których warto poprosić o weryfikację.

| Termin (pl) | Uwagi |
| --- | --- |
| szpula światłowodowa | en „fibre-optic spool” (brytyjska pisownia), de „Glasfaserspule”, fr „bobine de fibre optique”, it „bobina in fibra ottica”, sv/da/nb „fiberoptisk spole”, fi „valokuitukela”, uk „оптоволоконна котушка” |
| bezzałogowiec / bezzałogowy | użyto neutralnych form: „unmanned vehicle/system”, de „unbemanntes Fahrzeug”, fi „miehittämätön alus”, uk „безпілотник” |
| moduł pokładowy / naziemny (sky / ground) | nazwy „sky” i „ground” pozostawione jako nazwy produktów |
| odwrotne obciążenie | de „Reverse-Charge-Verfahren”, fr „autoliquidation”, it „inversione contabile”, sv „omvänd skattskyldighet”, da „omvendt betalingspligt”, nb „omvendt avgiftsplikt”, fi „käännetty verovelvollisuus”, uk „зворотне нарахування” |
| faktura proforma | we wszystkich językach „proforma” – sprawdzić zwyczaj zapisu (np. de „Proforma-Rechnung”) |
| odstąpienie od umowy | de „Widerruf”, fr „rétractation”, it „recesso”, sv „ångerrätt”, da „fortrydelsesret”, nb „angrerett”, fi „peruuttaminen” – sprawdzić zgodność z terminologią dyrektywy 2023/2673 w danym kraju |
| NIP / numer VAT | w stopce pokazano lokalną nazwę z dopiskiem „NIP” – sprawdzić czytelność |
| ścieżki URL | np. de `/kasse`, fr `/commande`, fi `/kassa` – lista w `src/i18n/routing.ts` |
| poradniki (`content/guides`) | 6 artykułów przetłumaczonych automatycznie z polskiego – do sprawdzenia, zwłaszcza terminologia techniczna (np. „tłumienie”, „naciąg”, „budżet optyczny”) |
