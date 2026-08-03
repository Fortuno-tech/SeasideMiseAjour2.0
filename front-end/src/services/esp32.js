import axiosInstance from "../api/axios";

const fetchMasters = async () => {
  const response = await axiosInstance.get("/esp32/masters");
  return response.data;
};

const fetchMaster = async (masterId) => {
  const response = await axiosInstance.get(`/esp32/masters/${masterId}`);
  return response.data;
};

const fetchMasterSlaves = async (masterId) => {
  const response = await axiosInstance.get(`/esp32/masters/${masterId}/slaves`);
  return response.data;
};

const fetchSlave = async (slaveId) => {
  const response = await axiosInstance.get(`/esp32/slaves/${slaveId}`);
  return response.data;
};

const fetchSlaveHistory = async (slaveId) => {
  const response = await axiosInstance.get(`/esp32/slaves/${slaveId}/history`);
  return response.data;
};

const registerMaster = async (master) => {
  const response = await axiosInstance.post("/esp32/masters", {
    adresseMac: master.adresseMac,
    nom: master.nom,
    evenementId: master.evenementId,
    categorieId: master.categorieId,
    licence: master.licence,
    moduleId: master.moduleId,
    seuil: master.seuil,
  });
  return response.data;
};

const associateSlave = async (masterId, payload) => {
  const response = await axiosInstance.post(`/esp32/masters/${masterId}/slaves`, payload);
  return response.data;
};

const sendConfig = async (masterId) => {
  return axiosInstance.post(`/esp32/masters/${masterId}/config/envoyer`);
};

export {
  fetchMasters,
  fetchMaster,
  fetchMasterSlaves,
  fetchSlave,
  fetchSlaveHistory,
  registerMaster,
  associateSlave,
  sendConfig,
};
