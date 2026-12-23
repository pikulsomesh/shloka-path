"""Makes the Odia typeface of the app from Odia OT Jagannatha: python3 tools/fonts/jagannatha.py Odia_OT_Jagannatha.TTF app/fonts/jagannatha

The typeface has small letters to stand below others, but its rules use only a few of them, so many joined letters of
Sanskrit came apart (ଟ୍‌କ). This adds the missing rules, two small letters (ଶ ଷ), and a plain ୱ, and leaves out hinting
and Latin. Needs fonttools and brotli. app/fonts/jagannatha/README.md has the source and licence.
"""
import hashlib
import sys

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

source, out = sys.argv[1:3]
font = TTFont(source)
glyf, hmtx, gsub = font['glyf'], font['hmtx'], font['GSUB'].table
lookups = gsub.LookupList.Lookup


def u(letter: str) -> str:
    return f'u{ord(letter):04X}'


def d(number: int) -> str:
    """The typeface gives its joined letters no names, only numbers."""
    return f'.notdef.{number}'


def draw(pen, name: str, scale=1.0, dx=0.0, dy=0.0) -> None:
    glyphs = font.getGlyphSet()
    recording = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(recording)
    recording.replay(TransformPen(pen, (scale, 0, 0, scale, dx, dy)))


def bounds(name: str):
    pen = BoundsPen(font.getGlyphSet())
    font.getGlyphSet()[name].draw(pen)
    return pen.bounds


order = font.getGlyphOrder()


def add(name: str, pieces, advance: int) -> str:
    pen = TTGlyphPen(None)
    for piece in pieces:
        draw(pen, *piece)
    glyph = pen.glyph()
    if name not in order:
        order.append(name)
        font.setGlyphOrder(order)
    glyf[name] = glyph
    glyph.recalcBounds(glyf)
    hmtx[name] = (advance, glyph.xMin)
    return name


# Small letters to stand below another, by number. The last three are made from the full letters.
SMALL = {
    'କ': 96, 'ଖ': 97, 'ଗ': 98, 'ଘ': 99, 'ଚ': 100, 'ଜ': 101, 'ଝ': 102, 'ଣ': 103, 'ତ': 104, 'ଥ': 105, 'ଧ': 106, 'ପ': 108, 'ଫ': 109,
    'ଭ': 111, 'ଛ': 118, 'ସ': 119, 'ଠ': 120, 'ଟ': 121, 'ଡ': 123, 'ଦ': 124, 'ହ': 158,
}
TOP, HEIGHT = 40, 690
# Lines get thin when a letter is made small, so it is drawn four times, a little apart.
THICKEN = [(x, y) for x in (-17, 17) for y in (-10, 10)]
below = {}


def small(name: str, glyph: str, most: float, thicken: bool) -> str:
    left, bottom, right, top = bounds(glyph)
    scale = min(HEIGHT / (top - bottom), most)
    return add(name, [(glyph, scale, 20 - right * scale + x, TOP - top * scale + y) for x, y in (THICKEN if thicken else [(0, 0)])], 31)


for letter in [*SMALL, 'ଶ', 'ଷ', 'ଢ']:
    glyph = d(SMALL[letter]) if letter in SMALL else u(letter)
    below[u(letter)] = small(f'below.{ord(letter):04X}', glyph, 0.9 if letter in SMALL else 1, letter not in 'କଜତଭଛ')
below[d(240)] = small('below.kssa', d(126), 0.9, True)

# What stands below such a small letter.
DROP = 560
third = {name: add(f'low.{i}', [(name, 1, 0, -DROP)], 31) for i, name in enumerate([d(107), d(110), d(112), d(114), d(115), d(128)])}
vowels = {name: add(f'low.{name}', [(name, 1, 0, -DROP)], 31) for name in map(u, 'ୁୂୃ')}

# ୱ was drawn in a form that readers no longer know.
wide = hmtx[u('ଓ')][0]
add(u('ୱ'), [(u('ଓ'),), (d(128), 1, wide, 0)], wide)

# Older print joins these signs to the letter, so that ତି is hard to tell from ତ. Somesh asked for plain signs. The hook of
# ଖି, ଥି and ଧି stays, because it is how they are written today.
for lookup in lookups:
    for table in lookup.SubTable:
        table = getattr(table, 'ExtSubTable', table)
        if table.LookupType == 4:
            for first, found in list(table.ligatures.items()):
                kept = [one for one in found if one.Component not in [[u(sign)] for sign in 'ାିୀୁ'] or first == u('ଂ') or first in map(u, 'ଖଥଧ')]
                if kept:
                    table.ligatures[first] = kept
                else:
                    del table.ligatures[first]

ligatures = {}
for lookup in lookups:
    for table in lookup.SubTable:
        table = getattr(table, 'ExtSubTable', table)
        if table.LookupType == 4:
            for first, found in table.ligatures.items():
                for one in found:
                    ligatures[(first, *one.Component)] = one.LigGlyph
VIRAMA, E = u('୍'), u('େ')
half_of = next(r.Feature.LookupListIndex for r in gsub.FeatureList.FeatureRecord if r.FeatureTag == 'half')
halves = {}
for index in half_of:
    for table in lookups[index].SubTable:
        for first, found in getattr(table, 'ExtSubTable', table).ligatures.items():
            halves.update({one.LigGlyph: first for one in found if one.Component == [VIRAMA]})
half_ra = next(half for half, full in halves.items() if full == u('ର'))
del halves[half_ra]
# Letters that the typeface has already joined to their vowel sign.
joined = {glyph: parts for parts, glyph in ligatures.items() if len(parts) == 2 and parts[0] in below and parts[1] in map(u, 'ାିୀ')}


def group(names) -> str:
    return '[' + ' '.join(names) + ']'


H, C, L, T, V = map(group, (halves, below, joined, third, vowels))
ya, ya_sign, ra_sign = u('ଯ'), d(164), d(114)
rules = f"""
lookup full {{ sub {H} by {group(halves.values())}; }} full;
lookup small {{ sub {C} by {group(below.values())}; }} small;
lookup low {{ sub {group([*third, *vowels])} by {group([*third.values(), *vowels.values()])}; }} low;
lookup part {{ {' '.join(f'sub {glyph} by {below[parts[0]]} {parts[1]};' for glyph, parts in joined.items())} }} part;
lookup ra {{ sub [{half_ra} {VIRAMA}] by {ra_sign}; }} ra;
lookup ya {{ sub {ya} by {ya_sign}; }} ya;
lookup raya {{ sub {half_ra} {ya} by {ya_sign}; }} raya;
lookup join {{
  ignore sub {H}' {C}' {T} {V};
  sub {H}' lookup full {half_ra}' lookup ra {ya}' lookup ya;
  sub {VIRAMA}' lookup ra {half_ra}' lookup raya {ya}';
  sub {H}' lookup full {C}' lookup small [{T[1:-1]} {V[1:-1]}]' lookup low;
  sub {H}' lookup full {C}' lookup small;
  sub {H}' lookup full {L}' lookup part;
}} join;
lookup hold {{ {' '.join(f'sub {E} {half} by e_{i};' for i, half in enumerate(halves))} }} hold;
lookup free {{ {' '.join(f'sub e_{i} by {half} {E};' for i, half in enumerate(halves))} }} free;
feature pres {{ lookup join; lookup hold; lookup free; }} pres;
"""
for i in range(len(halves)):
    add(f'e_{i}', [], 0)

# The rules are built in a copy, and then put after the typeface's own.
added = TTFont(source)
added.setGlyphOrder(order)
addOpenTypeFeaturesFromString(added, 'languagesystem orya dflt;\n' + rules, tables=['GSUB'])
new = added['GSUB'].table
start = len(lookups)
for lookup in new.LookupList.Lookup:
    for table in lookup.SubTable:
        table = getattr(table, 'ExtSubTable', table)
        for record in getattr(table, 'SubstLookupRecord', None) or []:
            record.LookupListIndex += start
        for sets in ('SubRuleSet', 'SubClassSet', 'ChainSubRuleSet', 'ChainSubClassSet'):
            for rule_set in getattr(table, sets, None) or []:
                for rule in getattr(rule_set, sets.replace('Set', ''), None) or [] if rule_set else []:
                    for record in rule.SubstLookupRecord:
                        record.LookupListIndex += start
own = next(r.Feature.LookupListIndex for r in new.FeatureList.FeatureRecord if r.FeatureTag == 'pres')
lookups.extend(new.LookupList.Lookup)
gsub.LookupList.LookupCount = len(lookups)
for record in gsub.FeatureList.FeatureRecord:
    if record.FeatureTag == 'pres':
        record.Feature.LookupListIndex += [index + start for index in own]
        record.Feature.LookupCount = len(record.Feature.LookupListIndex)

# ଡ଼ and ଢ଼, also with ୍, were marked as signs, so that a vowel sign jumped to the letter before.
classes = font['GDEF'].table.GlyphClassDef.classDefs
for number in (181, 182, 186, 187):
    classes[d(number)] = 1
for name in [*below.values(), *third.values(), *vowels.values()]:
    classes[name] = 3

font['maxp'].numGlyphs = len(order)
font['OS/2'].fsType = 0  # The licence allows any embedding.
for record in font['name'].names:
    if record.nameID == 5:
        record.string = 'V.2, changed for Shloka Path: more joined letters'
options = Options()
options.layout_features = ['*']
options.hinting = False
options.name_IDs = ['*']
options.drop_tables += ['PCLT', 'hdmx']
subsetter = Subsetter(options)
subsetter.populate(unicodes=[0x20, 0x964, 0x965, 0x200C, 0x200D, 0x25CC, *range(0xB00, 0xB80)])
subsetter.subset(font)
for flavor in ('woff2', 'woff'):
    font.flavor = flavor
    font.save(f'{out}/jagannatha-odia-400-normal.{flavor}')
print(hashlib.sha256(open(source, 'rb').read()).hexdigest())
