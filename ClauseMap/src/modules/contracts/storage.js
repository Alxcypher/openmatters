export const storage = {
  getContracts(userId) {
    try {
      const data = localStorage.getItem(`reparse_${userId}_contracts`);
      return data ? JSON.parse(data) : [];
    } catch { return []; }
  },
  saveContract(userId, contract) {
    const contracts = this.getContracts(userId);
    contracts.push(contract);
    localStorage.setItem(`reparse_${userId}_contracts`, JSON.stringify(contracts));
  },
  deleteContract(userId, contractId) {
    const contracts = this.getContracts(userId).filter(c => c.id !== contractId);
    localStorage.setItem(`reparse_${userId}_contracts`, JSON.stringify(contracts));
  },
  clearAll(userId) {
    localStorage.removeItem(`reparse_${userId}_contracts`);
  }
};
