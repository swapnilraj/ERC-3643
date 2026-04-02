// SPDX-License-Identifier: MIT
pragma solidity 0.8.17;

/// @dev Minimal surface to read Ownable / OwnableUpgradeable `owner()` on the bound token
interface IOwnable {
    function owner() external view returns (address);
}
