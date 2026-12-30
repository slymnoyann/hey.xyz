const ETHEREUM_ADDRESS_REGEX = /^0x[a-f0-9]{40}$/;

const formatAddress = (address: string | null, sliceSize = 4): string => {
  if (!address) {
    return "";
  }

  const formattedAddress = address.toLowerCase();

  if (ETHEREUM_ADDRESS_REGEX.test(formattedAddress)) {
    const start = formattedAddress.slice(0, sliceSize);
    const end = formattedAddress.slice(formattedAddress.length - sliceSize);
    return `${start}…${end}`;
  }

  return formattedAddress;
};

export default formatAddress;
