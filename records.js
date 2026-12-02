// Backend contract: standings({board, limit}) resolves to null or {top, ownRank}.
// Each top row is {rank, name, score}; scores on the heaviest board are kg.
// A backend owns player identity, verified score writes, ordering and tie rules.
const Records = (() => {
  const provider = window.MountainLakeRecordsProvider ?? { async standings() { return null; } };
  return {
    read(save) {
      const species = FV.FISH.filter(fish => save.book[fish.id]).map(fish => {
        const entry = save.book[fish.id];
        return { id: fish.id, caught: entry.n, heaviestKg: entry.kg };
      });
      return { ...save.stats, species };
    },
    async standings(query) { return provider.standings(query); }
  };
})();
