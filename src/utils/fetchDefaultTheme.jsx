import instance from "../Axios";

export const fetchDefaultTheme = async () => {
  try {
    const res = await instance.get("/IndustryDefaultTheme/GetAll");

    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.data)
      ? res.data.data
      : [];

    const d = list[0];

    if (!d) return null;

    return {
      sidebarBgColor: d.sidebarBgColor,
      sidebarTextColor: d.sidebarTextColor,
      sidebarActiveColor: d.sidebarActiveColor,
      sidebarHoverColor: d.sidebarHoverColor,
      buttonBgColor: d.buttonBgColor,
      buttonTextColor: d.buttonTextColor,
      buttonHoverColor: d.buttonHoverColor,
    };
  } catch (err) {
    console.error("FETCH INDUSTRY DEFAULT THEME ERROR:", err);
    return null;
  }
};