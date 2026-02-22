const STORAGE_KEY = (userId) => `reparse_${userId}_links`;

export const linkStorage = {
  getLinks(userId) {
    try {
      const data = localStorage.getItem(STORAGE_KEY(userId));
      return data ? JSON.parse(data) : [];
    } catch { return []; }
  },

  saveLink(userId, link) {
    const links = this.getLinks(userId);
    links.push(link);
    localStorage.setItem(STORAGE_KEY(userId), JSON.stringify(links));
  },

  updateLink(userId, linkId, updates) {
    const links = this.getLinks(userId).map(l =>
      l.id === linkId ? { ...l, ...updates } : l
    );
    localStorage.setItem(STORAGE_KEY(userId), JSON.stringify(links));
  },

  deleteLink(userId, linkId) {
    const links = this.getLinks(userId).filter(l => l.id !== linkId);
    localStorage.setItem(STORAGE_KEY(userId), JSON.stringify(links));
  },

  getLinksForContract(userId, contractId) {
    return this.getLinks(userId).filter(
      l => l.sourceContractId === contractId || l.targetContractId === contractId
    );
  },

  deleteLinksForContract(userId, contractId) {
    const links = this.getLinks(userId).filter(
      l => l.sourceContractId !== contractId && l.targetContractId !== contractId
    );
    localStorage.setItem(STORAGE_KEY(userId), JSON.stringify(links));
  },
};
