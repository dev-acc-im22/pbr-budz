// Unicode text transformations for LinkedIn formatting
export const toUnicodeBold = (text: string): string => {
  const normal = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bold = "𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵";
  let result = "";
  for (const char of text) {
    const idx = normal.indexOf(char);
    result += idx !== -1 ? bold.slice(idx * 2, idx * 2 + 2) : char;
  }
  return result;
};

export const toUnicodeItalic = (text: string): string => {
  const normal = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  const italic = "𝘈𝘉𝘊𝘋𝘌𝘍𝘎𝘏𝘐𝘑𝘒𝘓𝘔𝘕𝘖𝘗𝘘𝘙𝘚𝘛𝘜𝘝𝘞𝘟𝘠𝘡𝘢𝘣𝘤𝘥𝘦𝘧𝘨𝘩𝘪𝘫𝘬𝘭𝘮𝘯𝘰𝘱𝘲𝘳𝘴𝘵𝘶𝘷𝘸𝘹𝘺𝘻";
  let result = "";
  for (const char of text) {
    const idx = normal.indexOf(char);
    result += idx !== -1 ? italic.slice(idx * 2, idx * 2 + 2) : char;
  }
  return result;
};

export const getOptimalTimeSlots = () => {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  // Peak LinkedIn posting times: 8:15 AM, 12:30 PM, 5:15 PM
  const morningSlot = new Date(tomorrow);
  morningSlot.setHours(8, 15, 0, 0);

  const noonSlot = new Date(tomorrow);
  noonSlot.setHours(12, 30, 0, 0);

  const eveningSlot = new Date(tomorrow);
  eveningSlot.setHours(17, 15, 0, 0);

  return [
    { label: 'Tomorrow Morning Peak (8:15 AM)', date: morningSlot, tag: 'High Engagement' },
    { label: 'Tomorrow Midday Peak (12:30 PM)', date: noonSlot, tag: 'Lunchtime Readership' },
    { label: 'Tomorrow Evening Peak (5:15 PM)', date: eveningSlot, tag: 'End of Day Wrap' },
  ];
};
