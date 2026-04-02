// SPDX-License-Identifier: MIT
pragma solidity 0.8.17;

import "./IFixDescriptor.sol";

/// @notice Auxiliary contract that stores the FIX descriptor for an ERC-3643 token (Pattern B)
interface IFixDescriptorHolder {
    function setFixDescriptor(IFixDescriptor.FixDescriptor calldata descriptor) external;

    function asset() external view returns (address);
}
