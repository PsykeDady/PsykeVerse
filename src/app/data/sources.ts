// Unica configurazione delle sorgenti remote: nessuna copia dei JSON nel sito.
const raw = 'https://raw.githubusercontent.com/PsykeDady';
export const SOURCES: Record<string, { url: string; key: string }> = {
  tech: { url: `${raw}/NHexCafe/refs/heads/main/techPills.json`, key: 'techPills' },
  others: { url: `${raw}/NHexCafe/refs/heads/main/otherPills.json`, key: 'facts' },
  battute: { url: `${raw}/Battute.json/refs/heads/main/battute.json`, key: 'jokes' },
  proverbi: { url: `${raw}/Battute.json/refs/heads/main/battute.json`, key: 'itProverbs' },
  food: { url: `${raw}/Battute.json/refs/heads/main/funnyLaws.json`, key: 'foodLaws' },
};
