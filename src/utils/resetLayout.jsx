
import instance from "../Axios";

export const resetLayout = async ({
  industryId,
  moduleName,
  onSuccess,
  onError,
}) => {
  try {
    await instance.post(`/LeadFieldLayout/reset-layout`, null, {
      params: {
        industryId: Number(industryId),
        moduleName,
      },
    });
    if (onSuccess) onSuccess();
  } catch {
    if (onError) onError();
  }
};