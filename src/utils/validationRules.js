export const max30Chars = {
    max: 30,
    message: "Maximum 30 characters allowed",
};

export const toTitleCase = (str) => {
    if (!str) return '';
    return str
        .toLowerCase()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
};