import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

export const formatDateTime = (date, format = "MMM DD, YYYY") => {
  if (!date) return "-";

  return dayjs.utc(date).tz("Asia/Kolkata").format(format);
};